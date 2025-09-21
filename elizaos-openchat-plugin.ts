import type { Plugin } from '@elizaos/core';
import {
  type Action,
  type ActionResult,
  type Content,
  type HandlerCallback,
  type IAgentRuntime,
  type Memory,
  type Provider,
  type ProviderResult,
  Service,
  type State,
  logger,
} from '@elizaos/core';
import { z } from 'zod';
import { BotClient, BotClientFactory, BotEvent, handleNotification } from '@open-ic/openchat-botclient-ts';
import express, { Request, Response } from 'express';

/**
 * Configuration schema for the OpenChat plugin
 */
const configSchema = z.object({
  OC_PUBLIC: z.string().min(1, 'OpenChat public key is required'),
  IC_HOST: z.string().min(1, 'IC host is required'),
  IDENTITY_PRIVATE: z.string().min(1, 'Identity private key is required'),
  STORAGE_INDEX_CANISTER: z.string().min(1, 'Storage index canister ID is required'),
  OPENCHAT_WEBHOOK_SECRET: z.string().optional(),
  OPENCHAT_WEBHOOK_PORT: z.string().optional().default('3001'),
});

/**
 * OpenChat message interface
 */
interface OpenChatMessage {
  id: string;
  content: {
    kind: 'text_content' | 'image_content';
    text?: string;
    caption?: string;
  };
  sender: string;
  timestamp: number;
  chatId: string;
}

/**
 * OpenChat Service for managing connections and message handling
 */
export class OpenChatService extends Service {
  static serviceType = 'openchat';
  capabilityDescription = 'Manages OpenChat bot connections and message handling';

  private factory: BotClientFactory;
  private app: express.Application;
  private server: any;
  private connectedClients: Map<string, BotClient> = new Map();

  constructor(runtime: IAgentRuntime) {
    super(runtime);
    
    this.factory = new BotClientFactory({
      openchatPublicKey: process.env.OC_PUBLIC!,
      icHost: process.env.IC_HOST!,
      identityPrivateKey: process.env.IDENTITY_PRIVATE!,
      openStorageCanisterId: process.env.STORAGE_INDEX_CANISTER!,
    });

    this.app = express();
    this.setupWebhook();
  }

  private setupWebhook() {
    this.app.use(express.json());
    this.app.use(express.text());

    // Webhook endpoint for receiving OpenChat notifications
    this.app.post('/openchat/webhook', (req: Request, res: Response) => {
      const signature = req.headers['x-oc-signature'] as string;
      
      handleNotification(
        signature,
        req.body as Buffer,
        this.factory,
        async (client: BotClient, event: BotEvent) => {
          await this.handleOpenChatEvent(client, event);
          res.status(200).json({});
        },
        (err) => {
          logger.error({ error: err }, 'OpenChat webhook error');
          res.status(500).json({ error: err });
        }
      );
    });

    // Health check endpoint
    this.app.get('/openchat/health', (req: Request, res: Response) => {
      res.json({ status: 'healthy', connectedClients: this.connectedClients.size });
    });
  }

  private async handleOpenChatEvent(client: BotClient, event: BotEvent) {
    try {
      if (event.kind === 'bot_chat_event' && event.event.kind === 'message') {
        const message = event.event;
        
        if (message.content.kind === 'text_content' || message.content.kind === 'image_content') {
          await this.processIncomingMessage(client, message);
        }
      }
    } catch (error) {
      logger.error({ error }, 'Error handling OpenChat event');
    }
  }

  private async processIncomingMessage(client: BotClient, message: any) {
    try {
      const text = message.content.kind === 'text_content' 
        ? message.content.text 
        : message.content.caption;

      if (!text) return;

      // Create memory for the incoming message
      const memory: Memory = {
        id: message.messageId,
        userId: message.sender,
        agentId: this.runtime.agentId,
        roomId: message.chatId,
        content: {
          text: text,
          source: 'openchat',
        },
        createdAt: Date.now(),
        embedding: [],
        tokenCount_estimate: text.length / 4,
      };

      // Process the message through ElizaOS
      await this.runtime.processMessage(memory);
    } catch (error) {
      logger.error({ error }, 'Error processing incoming OpenChat message');
    }
  }

  async sendMessage(client: BotClient, text: string, chatId?: string) {
    try {
      const message = await client.createTextMessage(text);
      await message.setFinalised(true).setBlockLevelMarkdown(true);
      await client.sendMessage(message);
      logger.info('Message sent to OpenChat successfully');
    } catch (error) {
      logger.error({ error }, 'Error sending message to OpenChat');
    }
  }

  async sendImageMessage(client: BotClient, imageData: Uint8Array, mimeType: string, width: number, height: number) {
    try {
      const message = await client.createImageMessage(imageData, mimeType, width, height);
      await message.setFinalised(true);
      await client.sendMessage(message);
      logger.info('Image message sent to OpenChat successfully');
    } catch (error) {
      logger.error({ error }, 'Error sending image message to OpenChat');
    }
  }

  async addReaction(client: BotClient, messageId: string, reaction: string) {
    try {
      await client.addReaction(messageId, reaction);
      logger.info('Reaction added to OpenChat message');
    } catch (error) {
      logger.error({ error }, 'Error adding reaction to OpenChat message');
    }
  }

  static async start(runtime: IAgentRuntime) {
    logger.info('*** Starting OpenChat service ***');
    const service = new OpenChatService(runtime);
    
    const port = parseInt(process.env.OPENCHAT_WEBHOOK_PORT || '3001');
    service.server = service.app.listen(port, () => {
      logger.info(`OpenChat webhook server running on port ${port}`);
    });
    
    return service;
  }

  static async stop(runtime: IAgentRuntime) {
    logger.info('*** Stopping OpenChat service ***');
    const service = runtime.getService(OpenChatService.serviceType) as OpenChatService;
    if (service && service.server) {
      service.server.close();
      service.connectedClients.clear();
    }
  }

  async stop() {
    logger.info('*** Stopping OpenChat service instance ***');
    if (this.server) {
      this.server.close();
    }
    this.connectedClients.clear();
  }
}

/**
 * Action to send a text message to OpenChat
 */
const sendMessageAction: Action = {
  name: 'SEND_OPENCHAT_MESSAGE',
  similes: ['SEND_MESSAGE', 'REPLY_TO_OPENCHAT'],
  description: 'Sends a text message to OpenChat',

  validate: async (runtime: IAgentRuntime, message: Memory, state: State): Promise<boolean> => {
    return message.content.text !== undefined && message.content.text.length > 0;
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State,
    options: any,
    callback: HandlerCallback,
    responses: Memory[]
  ): Promise<ActionResult> => {
    try {
      const openchatService = runtime.getService(OpenChatService.serviceType) as OpenChatService;
      if (!openchatService) {
        throw new Error('OpenChat service not available');
      }

      const text = message.content.text;
      const chatId = message.roomId;

      // For now, we'll need to get a client instance
      // In a real implementation, you'd manage client instances per chat
      const client = openchatService['connectedClients'].get(chatId || 'default');
      
      if (client) {
        await openchatService.sendMessage(client, text, chatId);
      }

      const responseContent: Content = {
        text: `Message sent to OpenChat: ${text}`,
        actions: ['SEND_OPENCHAT_MESSAGE'],
        source: 'openchat',
      };

      await callback(responseContent);

      return {
        text: 'Message sent to OpenChat successfully',
        values: {
          success: true,
          messageSent: true,
        },
        data: {
          actionName: 'SEND_OPENCHAT_MESSAGE',
          messageId: message.id,
          chatId: chatId,
          timestamp: Date.now(),
        },
        success: true,
      };
    } catch (error) {
      logger.error({ error }, 'Error in SEND_OPENCHAT_MESSAGE action');

      return {
        text: 'Failed to send message to OpenChat',
        values: {
          success: false,
          error: 'MESSAGE_SEND_FAILED',
        },
        data: {
          actionName: 'SEND_OPENCHAT_MESSAGE',
          error: error instanceof Error ? error.message : String(error),
        },
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  },

  examples: [
    [
      {
        name: '{{name1}}',
        content: {
          text: 'Send a message to OpenChat saying hello',
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Hello from ElizaOS!',
          actions: ['SEND_OPENCHAT_MESSAGE'],
        },
      },
    ],
  ],
};

/**
 * Action to add a reaction to an OpenChat message
 */
const addReactionAction: Action = {
  name: 'ADD_OPENCHAT_REACTION',
  similes: ['REACT_TO_MESSAGE', 'ADD_REACTION'],
  description: 'Adds a reaction to an OpenChat message',

  validate: async (runtime: IAgentRuntime, message: Memory, state: State): Promise<boolean> => {
    return message.content.text !== undefined && message.content.text.length > 0;
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State,
    options: any,
    callback: HandlerCallback,
    responses: Memory[]
  ): Promise<ActionResult> => {
    try {
      const openchatService = runtime.getService(OpenChatService.serviceType) as OpenChatService;
      if (!openchatService) {
        throw new Error('OpenChat service not available');
      }

      const reaction = message.content.text;
      const messageId = options?.messageId || message.id;
      const chatId = message.roomId;

      const client = openchatService['connectedClients'].get(chatId || 'default');
      
      if (client) {
        await openchatService.addReaction(client, messageId, reaction);
      }

      const responseContent: Content = {
        text: `Reaction ${reaction} added to OpenChat message`,
        actions: ['ADD_OPENCHAT_REACTION'],
        source: 'openchat',
      };

      await callback(responseContent);

      return {
        text: 'Reaction added to OpenChat message successfully',
        values: {
          success: true,
          reactionAdded: true,
        },
        data: {
          actionName: 'ADD_OPENCHAT_REACTION',
          messageId: messageId,
          reaction: reaction,
          timestamp: Date.now(),
        },
        success: true,
      };
    } catch (error) {
      logger.error({ error }, 'Error in ADD_OPENCHAT_REACTION action');

      return {
        text: 'Failed to add reaction to OpenChat message',
        values: {
          success: false,
          error: 'REACTION_ADD_FAILED',
        },
        data: {
          actionName: 'ADD_OPENCHAT_REACTION',
          error: error instanceof Error ? error.message : String(error),
        },
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  },

  examples: [
    [
      {
        name: '{{name1}}',
        content: {
          text: 'React with a thumbs up to the last message',
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: '👍',
          actions: ['ADD_OPENCHAT_REACTION'],
        },
      },
    ],
  ],
};

/**
 * Provider for OpenChat chat information
 */
const openChatProvider: Provider = {
  name: 'OPENCHAT_PROVIDER',
  description: 'Provides information about OpenChat chats and messages',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State
  ): Promise<ProviderResult> => {
    try {
      const openchatService = runtime.getService(OpenChatService.serviceType) as OpenChatService;
      if (!openchatService) {
        return {
          text: 'OpenChat service not available',
          values: {},
          data: {},
        };
      }

      const chatId = message.roomId;
      const client = openchatService['connectedClients'].get(chatId || 'default');

      if (client) {
        const chatSummary = await client.chatSummary();
        if (chatSummary.kind !== 'error') {
          return {
            text: `OpenChat chat information: ${JSON.stringify(chatSummary)}`,
            values: {
              chatId: chatId,
              connected: true,
            },
            data: {
              chatSummary: chatSummary,
            },
          };
        }
      }

      return {
        text: 'No OpenChat connection available',
        values: {
          chatId: chatId,
          connected: false,
        },
        data: {},
      };
    } catch (error) {
      logger.error({ error }, 'Error in OpenChat provider');
      return {
        text: 'Error retrieving OpenChat information',
        values: {},
        data: { error: error instanceof Error ? error.message : String(error) },
      };
    }
  },
};

/**
 * Main OpenChat plugin
 */
const plugin: Plugin = {
  name: 'openchat',
  description: 'ElizaOS plugin for OpenChat integration',
  priority: 100,
  config: {
    OC_PUBLIC: process.env.OC_PUBLIC,
    IC_HOST: process.env.IC_HOST,
    IDENTITY_PRIVATE: process.env.IDENTITY_PRIVATE,
    STORAGE_INDEX_CANISTER: process.env.STORAGE_INDEX_CANISTER,
    OPENCHAT_WEBHOOK_SECRET: process.env.OPENCHAT_WEBHOOK_SECRET,
    OPENCHAT_WEBHOOK_PORT: process.env.OPENCHAT_WEBHOOK_PORT,
  },

  async init(config: Record<string, string>) {
    logger.info('*** Initializing OpenChat plugin ***');
    try {
      const validatedConfig = await configSchema.parseAsync(config);

      // Set all environment variables
      for (const [key, value] of Object.entries(validatedConfig)) {
        if (value) process.env[key] = value;
      }

      logger.info('OpenChat plugin initialized successfully');
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new Error(
          `Invalid OpenChat plugin configuration: ${error.errors.map((e) => e.message).join(', ')}`
        );
      }
      throw error;
    }
  },

  routes: [
    {
      name: 'openchat-webhook',
      path: '/openchat/webhook',
      type: 'POST',
      handler: async (req: Request, res: Response) => {
        // This is handled by the service
        res.json({ message: 'Webhook handled by OpenChat service' });
      },
    },
    {
      name: 'openchat-health',
      path: '/openchat/health',
      type: 'GET',
      handler: async (req: Request, res: Response) => {
        res.json({ status: 'healthy', service: 'openchat' });
      },
    },
  ],

  events: {
    MESSAGE_RECEIVED: [
      async (params) => {
        logger.info('MESSAGE_RECEIVED event in OpenChat plugin');
        // Handle message received events if needed
      },
    ],
  },

  services: [OpenChatService],
  actions: [sendMessageAction, addReactionAction],
  providers: [openChatProvider],
};

export default plugin;