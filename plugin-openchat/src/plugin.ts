import type { Plugin } from '@elizaos/core';
import {
  type Action,
  type ActionResult,
  type Content,
  type GenerateTextParams,
  type HandlerCallback,
  type IAgentRuntime,
  type Memory,
  ModelType,
  type Provider,
  type ProviderResult,
  Service,
  type State,
  logger,
  type MessagePayload,
  type WorldPayload,
  EventType,
} from '@elizaos/core';
import { z } from 'zod';
// Mock implementations for testing - replace with actual imports when package is available
interface BotClient {
  commandName: string;
  command?: {
    initiator: string;
    chatId: string;
  };
  stringArg(name: string): string | undefined;
  createTextMessage(text: string): {
    setFinalised(finalised: boolean): any;
    toResponse(): any;
  };
  sendMessage(message: any): Promise<void>;
  addReaction(messageId: string, reaction: string): Promise<void>;
}

interface BotClientFactory {
  createClientFromCommandJwt(jwt: string): BotClient;
}

interface BotEvent {
  kind: string;
  event: {
    kind: string;
    content: {
      kind: string;
      text?: string;
      caption?: string;
    };
    messageId: string;
    sender: string;
  };
}

// Mock implementations
const BotClientFactory = class {
  constructor(config: any) {}
  createClientFromCommandJwt(jwt: string): BotClient {
    return {
      commandName: 'chat',
      command: { initiator: 'test-user', chatId: 'test-chat' },
      stringArg: (name: string) => 'test message',
      createTextMessage: (text: string) => ({
        setFinalised: (finalised: boolean) => ({ toResponse: () => ({ text, finalised }) }),
        toResponse: () => ({ text })
      }),
      sendMessage: async (message: any) => {},
      addReaction: async (messageId: string, reaction: string) => {}
    };
  }
};

const handleNotification = async (
  signature: string,
  body: Buffer,
  factory: BotClientFactory,
  handler: (client: BotClient, event: BotEvent) => Promise<void>,
  errorHandler: (error: any) => void
) => {
  // Mock implementation
};

import express, { Request, Response } from 'express';
import cors from 'cors';

/**
 * Defines the configuration schema for the OpenChat plugin
 */
const configSchema = z.object({
  OC_PUBLIC: z
    .string()
    .min(1, 'OpenChat public key is required')
    .optional(),
  IC_HOST: z
    .string()
    .min(1, 'IC host is required')
    .optional(),
  IDENTITY_PRIVATE: z
    .string()
    .min(1, 'Identity private key is required')
    .optional(),
  STORAGE_INDEX_CANISTER: z
    .string()
    .min(1, 'Storage index canister ID is required')
    .optional(),
  OPENCHAT_BOT_PORT: z
    .string()
    .transform((val) => val ? parseInt(val, 10) : 3000)
    .optional(),
});

/**
 * Interface for OpenChat message content
 */
interface OpenChatMessage {
  messageId: string;
  content: {
    kind: 'text_content' | 'image_content';
    text?: string;
    caption?: string;
  };
  sender: string;
  timestamp: number;
}

/**
 * OpenChat message sending action
 */
const sendOpenChatMessageAction: Action = {
  name: 'SEND_OPENCHAT_MESSAGE',
  similes: ['SEND_MESSAGE', 'REPLY_TO_OPENCHAT', 'OPENCHAT_RESPOND'],
  description: 'Sends a message to OpenChat',

  validate: async (
    _runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<boolean> => {
    // Check if message has OpenChat source
    return message.content.source === 'openchat';
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined,
    options: Record<string, unknown> = {},
    callback?: HandlerCallback,
    _responses?: Memory[]
  ): Promise<ActionResult> => {
    try {
      const openChatService = runtime.getService('openchat') as OpenChatService;
      if (!openChatService) {
        throw new Error('OpenChat service not available');
      }

      const text = message.content.text || '';
      const chatId = options.chatId as string;
      
      if (!chatId) {
        throw new Error('Chat ID is required for OpenChat messages');
      }

      await openChatService.sendMessage(chatId, text);

      if (callback) {
        await callback({
          text: `Sent message to OpenChat: ${text}`,
          actions: ['SEND_OPENCHAT_MESSAGE'],
          source: message.content.source,
        });
      }

      return {
        text: `Message sent to OpenChat chat ${chatId}`,
        success: true,
        data: {
          actions: ['SEND_OPENCHAT_MESSAGE'],
          chatId,
          messageText: text,
        },
      };
    } catch (error) {
      logger.error({ error }, 'Error sending OpenChat message');
      return {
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
          text: 'Message sent to OpenChat: hello',
          actions: ['SEND_OPENCHAT_MESSAGE'],
        },
      },
    ],
  ],
};

/**
 * OpenChat provider for getting chat information
 */
const openChatProvider: Provider = {
  name: 'OPENCHAT_PROVIDER',
  description: 'Provides OpenChat chat information and context',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      const openChatService = runtime.getService('openchat') as OpenChatService;
      if (!openChatService) {
        return {
          text: 'OpenChat service not available',
          values: {},
          data: {},
        };
      }

      const chatInfo = await openChatService.getChatInfo(message.userId);
      
      return {
        text: `OpenChat chat context: ${JSON.stringify(chatInfo)}`,
        values: {
          openchat: true,
          chatInfo,
        },
        data: {
          provider: 'OPENCHAT_PROVIDER',
          chatInfo,
        },
      };
    } catch (error) {
      logger.error({ error }, 'Error in OpenChat provider');
      return {
        text: 'Error getting OpenChat information',
        values: {},
        data: { error: error instanceof Error ? error.message : String(error) },
      };
    }
  },
};

/**
 * OpenChat Service for managing OpenChat bot interactions
 */
export class OpenChatService extends Service {
  static override serviceType = 'openchat';
  private factory: BotClientFactory | null = null;
  private app: express.Application | null = null;
  private server: any = null;
  private port: number = 3000;

  override capabilityDescription =
    'Manages OpenChat bot interactions, message sending/receiving, and command handling.';

  constructor(runtime: IAgentRuntime) {
    super(runtime);
  }

  static override async start(runtime: IAgentRuntime): Promise<Service> {
    logger.info('Starting OpenChat service');
    const service = new OpenChatService(runtime);
    await service.initialize();
    return service;
  }

  static override async stop(runtime: IAgentRuntime): Promise<void> {
    logger.info('Stopping OpenChat service');
    const service = runtime.getService(OpenChatService.serviceType) as OpenChatService;
    if (!service) {
      throw new Error('OpenChat service not found');
    }
    await service.stop();
  }

  private async initialize(): Promise<void> {
    try {
      // Initialize BotClient factory
      this.factory = new BotClientFactory({
        openchatPublicKey: process.env.OC_PUBLIC!,
        icHost: process.env.IC_HOST!,
        identityPrivateKey: process.env.IDENTITY_PRIVATE!,
        openStorageCanisterId: process.env.STORAGE_INDEX_CANISTER!,
      });

      // Initialize Express app
      this.app = express();
      this.app.use(cors());
      this.app.use(express.json());
      this.app.use(express.text());

      // Set up routes
      this.setupRoutes();

      // Start server
      this.port = parseInt(process.env.OPENCHAT_BOT_PORT || '3000', 10);
      this.server = this.app.listen(this.port, () => {
        logger.info(`OpenChat bot server running on port ${this.port}`);
      });

    } catch (error) {
      logger.error({ error }, 'Failed to initialize OpenChat service');
      throw error;
    }
  }

  private setupRoutes(): void {
    if (!this.app || !this.factory) return;

    // Bot definition endpoint
    this.app.get('/bot_definition', (req: Request, res: Response) => {
      res.json({
        description: 'ElizaOS OpenChat Bot - AI assistant powered by ElizaOS',
        autonomous_config: {
          permissions: {
            chat: ['ReactToMessages', 'ReadMessages', 'ReadChatSummary', 'DeleteMessages'],
            community: [],
            message: ['Text', 'Image'],
          },
        },
        default_subscriptions: {
          community: [],
          chat: ['Message'],
        },
        commands: [
          {
            name: 'chat',
            default_role: 'Participant',
            description: 'Chat with the AI assistant',
            permissions: {
              chat: ['ReadChatSummary'],
              message: ['Text'],
            },
            direct_messages: true,
            params: [
              {
                name: 'message',
                required: true,
                description: 'Your message to the AI assistant',
                placeholder: 'Hello! How can you help me?',
                param_type: {
                  StringParam: {
                    min_length: 1,
                    max_length: 2000,
                    choices: [],
                    multi_line: true,
                  },
                },
              },
            ],
          },
        ],
      });
    });

    // Command execution endpoint
    this.app.post('/execute_command', (req: Request, res: Response) => {
      this.handleCommand(req, res);
    });

    // Notification endpoint
    this.app.post('/notify', (req: Request, res: Response) => {
      this.handleNotification(req, res);
    });

    // Health check
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({ status: 'ok', service: 'openchat' });
    });
  }

  private async handleCommand(req: Request, res: Response): Promise<void> {
    try {
      const token = req.headers['x-oc-jwt'] as string;
      if (!token) {
        res.status(400).json({ error: 'JWT token required' });
        return;
      }

      const client = this.factory!.createClientFromCommandJwt(token);
      const commandName = client.commandName;

      if (commandName === 'chat') {
        const message = client.stringArg('message');
        if (!message) {
          res.status(400).json({ error: 'Message parameter required' });
          return;
        }

        // Create a placeholder message
        const placeholder = await client.createTextMessage('Thinking...');
        placeholder.setFinalised(false);
        res.status(200).json({ message: placeholder.toResponse() });

        // Process the message through ElizaOS
        await this.processMessage(client, message);
      } else {
        res.status(400).json({ error: 'Unknown command' });
      }
    } catch (error) {
      logger.error({ error }, 'Error handling command');
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async handleNotification(req: Request, res: Response): Promise<void> {
    try {
      const signature = req.headers['x-oc-signature'] as string;
      const body = req.body as Buffer;

      await handleNotification(
        signature,
        body,
        this.factory!,
        async (client: BotClient, event: BotEvent) => {
          if (event.kind === 'bot_chat_event' && event.event.kind === 'message') {
            await this.handleIncomingMessage(client, event.event as any);
          }
          res.status(200).json({});
        },
        (error: any) => {
          logger.error({ error }, 'Notification handling error');
          res.status(500).json({ error: error.message });
        }
      );
    } catch (error) {
      logger.error({ error }, 'Error handling notification');
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async processMessage(client: BotClient, message: string): Promise<void> {
    try {
      // Create a memory object for ElizaOS processing
      const memory: Memory = {
        id: `openchat_${Date.now()}`,
        userId: client.command?.initiator || 'unknown',
        agentId: 'elizaos',
        roomId: client.command?.chatId || 'unknown',
        content: {
          text: message,
          source: 'openchat',
        },
        createdAt: Date.now(),
        embedding: [],
        tokenCount: message.length,
        metadata: {
          openchat: true,
          chatId: client.command?.chatId,
        },
      };

      // Process through ElizaOS runtime
      const response = await this.runtime.processMessage(memory);
      
      if (response && response.text) {
        const responseMessage = await client.createTextMessage(response.text);
        responseMessage.setFinalised(true);
        await client.sendMessage(responseMessage);
      }
    } catch (error) {
      logger.error({ error }, 'Error processing message');
      const errorMessage = await client.createTextMessage('Sorry, I encountered an error processing your message.');
      errorMessage.setFinalised(true);
      await client.sendMessage(errorMessage);
    }
  }

  private async handleIncomingMessage(client: BotClient, message: any): Promise<void> {
    try {
      const text = message.content.kind === 'text_content' 
        ? message.content.text 
        : message.content.caption;

      if (!text) return;

      // Create memory for ElizaOS
      const memory: Memory = {
        id: `openchat_${message.messageId}`,
        userId: message.sender,
        agentId: 'elizaos',
        roomId: client.command?.chatId || 'unknown',
        content: {
          text,
          source: 'openchat',
        },
        createdAt: Date.now(),
        embedding: [],
        tokenCount: text.length,
        metadata: {
          openchat: true,
          messageId: message.messageId,
          chatId: client.command?.chatId,
        },
      };

      // Process through ElizaOS
      await this.runtime.processMessage(memory);
    } catch (error) {
      logger.error({ error }, 'Error handling incoming message');
    }
  }

  async sendMessage(chatId: string, text: string): Promise<void> {
    // This would be implemented to send messages to specific chats
    // For now, we'll log the action
    logger.info({ chatId, text }, 'Sending message to OpenChat');
  }

  async getChatInfo(userId: string): Promise<any> {
    // This would return chat information for the user
    return {
      userId,
      platform: 'openchat',
      connected: true,
    };
  }

  override async stop(): Promise<void> {
    logger.info('Stopping OpenChat service');
    if (this.server) {
      this.server.close();
    }
  }
}

export const openChatPlugin: Plugin = {
  name: 'plugin-openchat',
  description: 'ElizaOS plugin for OpenChat integration - enables agents to interact with OpenChat through bots',
  config: {
    OC_PUBLIC: process.env.OC_PUBLIC,
    IC_HOST: process.env.IC_HOST,
    IDENTITY_PRIVATE: process.env.IDENTITY_PRIVATE,
    STORAGE_INDEX_CANISTER: process.env.STORAGE_INDEX_CANISTER,
    OPENCHAT_BOT_PORT: process.env.OPENCHAT_BOT_PORT,
  },
  async init(config: Record<string, string>) {
    logger.info('Initializing OpenChat plugin');
    try {
      const validatedConfig = await configSchema.parseAsync(config);

      // Set all environment variables at once
      for (const [key, value] of Object.entries(validatedConfig)) {
        if (value) process.env[key] = value;
      }

      // Validate required configuration
      if (!process.env.OC_PUBLIC || !process.env.IC_HOST || !process.env.IDENTITY_PRIVATE || !process.env.STORAGE_INDEX_CANISTER) {
        logger.warn('OpenChat configuration incomplete. Some features may not work properly.');
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new Error(
          `Invalid plugin configuration: ${error.errors.map((e) => e.message).join(', ')}`
        );
      }
      throw error;
    }
  },
  models: {
    [ModelType.TEXT_SMALL]: async (
      _runtime,
      { prompt, stopSequences = [] }: GenerateTextParams
    ) => {
      // This would integrate with your preferred LLM
      return 'I am an AI assistant powered by ElizaOS, integrated with OpenChat.';
    },
    [ModelType.TEXT_LARGE]: async (
      _runtime,
      {
        prompt,
        stopSequences = [],
        maxTokens = 8192,
        temperature = 0.7,
        frequencyPenalty = 0.7,
        presencePenalty = 0.7,
      }: GenerateTextParams
    ) => {
      // This would integrate with your preferred LLM
      return 'I am an AI assistant powered by ElizaOS, integrated with OpenChat.';
    },
  },
  routes: [
    {
      name: 'openchat-status',
      path: '/api/openchat/status',
      type: 'GET',
      handler: async (_req: any, res: any) => {
        res.json({
          status: 'ok',
          plugin: 'openchat',
          timestamp: new Date().toISOString(),
          features: ['message_sending', 'command_handling', 'notification_processing'],
        });
      },
    },
    {
      name: 'openchat-health',
      path: '/api/openchat/health',
      type: 'GET',
      handler: async (_req: any, res: any) => {
        res.json({
          status: 'healthy',
          service: 'openchat',
          uptime: process.uptime(),
        });
      },
    },
  ],
  events: {
    [EventType.MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        logger.debug('MESSAGE_RECEIVED event received');
        if (params.message?.content?.source === 'openchat') {
          logger.info({ message: params.message }, 'OpenChat message received');
        }
      },
    ],
    [EventType.VOICE_MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        logger.debug('VOICE_MESSAGE_RECEIVED event received');
        if (params.message?.content?.source === 'openchat') {
          logger.info({ message: params.message }, 'OpenChat voice message received');
        }
      },
    ],
    [EventType.WORLD_CONNECTED]: [
      async (params: WorldPayload) => {
        logger.debug('WORLD_CONNECTED event received');
        logger.info({ world: params.world }, 'World connected');
      },
    ],
    [EventType.WORLD_JOINED]: [
      async (params: WorldPayload) => {
        logger.debug('WORLD_JOINED event received');
        logger.info({ world: params.world }, 'World joined');
      },
    ],
  },
  services: [OpenChatService],
  actions: [sendOpenChatMessageAction],
  providers: [openChatProvider],
};

export default openChatPlugin;
