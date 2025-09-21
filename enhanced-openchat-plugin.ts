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
import { 
  BotClient, 
  BotClientFactory, 
  BotEvent, 
  handleNotification,
  Message,
  ChatCompletionMessageParam 
} from '@open-ic/openchat-botclient-ts';
import express, { Request, Response } from 'express';
import OpenAI from 'openai';

/**
 * Enhanced configuration schema for the OpenChat plugin
 */
const configSchema = z.object({
  OC_PUBLIC: z.string().min(1, 'OpenChat public key is required'),
  IC_HOST: z.string().min(1, 'IC host is required'),
  IDENTITY_PRIVATE: z.string().min(1, 'Identity private key is required'),
  STORAGE_INDEX_CANISTER: z.string().min(1, 'Storage index canister ID is required'),
  OPENCHAT_WEBHOOK_SECRET: z.string().optional(),
  OPENCHAT_WEBHOOK_PORT: z.string().optional().default('3001'),
  OPENAI_API_KEY: z.string().optional(),
  ENABLE_AI_RESPONSES: z.string().optional().default('true'),
  MAX_MESSAGE_LENGTH: z.string().optional().default('2000'),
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
 * Client session interface
 */
interface ClientSession {
  client: BotClient;
  chatId: string;
  lastActivity: number;
  messageHistory: ChatCompletionMessageParam[];
}

/**
 * Enhanced OpenChat Service with better client management
 */
export class EnhancedOpenChatService extends Service {
  static serviceType = 'enhanced-openchat';
  capabilityDescription = 'Enhanced OpenChat service with AI integration and better client management';

  private factory: BotClientFactory;
  private app: express.Application;
  private server: any;
  private clientSessions: Map<string, ClientSession> = new Map();
  private openai?: OpenAI;
  private maxMessageLength: number = 2000;
  private enableAIResponses: boolean = true;

  constructor(runtime: IAgentRuntime) {
    super(runtime);
    
    this.factory = new BotClientFactory({
      openchatPublicKey: process.env.OC_PUBLIC!,
      icHost: process.env.IC_HOST!,
      identityPrivateKey: process.env.IDENTITY_PRIVATE!,
      openStorageCanisterId: process.env.STORAGE_INDEX_CANISTER!,
    });

    // Initialize OpenAI if API key is provided
    if (process.env.OPENAI_API_KEY) {
      this.openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }

    this.maxMessageLength = parseInt(process.env.MAX_MESSAGE_LENGTH || '2000');
    this.enableAIResponses = process.env.ENABLE_AI_RESPONSES === 'true';

    this.app = express();
    this.setupWebhook();
    this.startCleanupInterval();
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
      res.json({ 
        status: 'healthy', 
        activeSessions: this.clientSessions.size,
        aiEnabled: this.enableAIResponses,
        openaiConfigured: !!this.openai
      });
    });

    // Get chat history endpoint
    this.app.get('/openchat/chat/:chatId/history', (req: Request, res: Response) => {
      const chatId = req.params.chatId;
      const session = this.clientSessions.get(chatId);
      
      if (session) {
        res.json({
          chatId,
          messageCount: session.messageHistory.length,
          lastActivity: session.lastActivity,
          messages: session.messageHistory.slice(-10) // Last 10 messages
        });
      } else {
        res.status(404).json({ error: 'Chat session not found' });
      }
    });
  }

  private startCleanupInterval() {
    // Clean up inactive sessions every 30 minutes
    setInterval(() => {
      const now = Date.now();
      const inactiveThreshold = 30 * 60 * 1000; // 30 minutes
      
      for (const [chatId, session] of this.clientSessions.entries()) {
        if (now - session.lastActivity > inactiveThreshold) {
          this.clientSessions.delete(chatId);
          logger.info(`Cleaned up inactive session for chat ${chatId}`);
        }
      }
    }, 30 * 60 * 1000);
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

      const chatId = message.chatId;
      
      // Get or create client session
      let session = this.clientSessions.get(chatId);
      if (!session) {
        session = {
          client,
          chatId,
          lastActivity: Date.now(),
          messageHistory: []
        };
        this.clientSessions.set(chatId, session);
      }

      // Update last activity
      session.lastActivity = Date.now();

      // Add message to history
      session.messageHistory.push({
        role: 'user',
        content: text
      });

      // Keep only last 50 messages to prevent memory issues
      if (session.messageHistory.length > 50) {
        session.messageHistory = session.messageHistory.slice(-50);
      }

      // Create memory for the incoming message
      const memory: Memory = {
        id: message.messageId,
        userId: message.sender,
        agentId: this.runtime.agentId,
        roomId: chatId,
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

      // If AI responses are enabled and OpenAI is configured, generate a response
      if (this.enableAIResponses && this.openai) {
        await this.generateAIResponse(session, text);
      }

    } catch (error) {
      logger.error({ error }, 'Error processing incoming OpenChat message');
    }
  }

  private async generateAIResponse(session: ClientSession, userMessage: string) {
    try {
      if (!this.openai) return;

      const systemPrompt = "You are a helpful AI assistant integrated with ElizaOS. You provide concise, helpful responses. Keep responses under 500 characters.";
      
      const messages: ChatCompletionMessageParam[] = [
        { role: 'system', content: systemPrompt },
        ...session.messageHistory.slice(-10), // Last 10 messages for context
        { role: 'user', content: userMessage }
      ];

      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        max_tokens: 150,
        temperature: 0.7,
      });

      const aiResponse = completion.choices[0].message.content;
      if (aiResponse) {
        // Add AI response to history
        session.messageHistory.push({
          role: 'assistant',
          content: aiResponse
        });

        // Send response to OpenChat
        await this.sendMessage(session.client, aiResponse, session.chatId);
      }
    } catch (error) {
      logger.error({ error }, 'Error generating AI response');
    }
  }

  async sendMessage(client: BotClient, text: string, chatId?: string) {
    try {
      // Truncate message if too long
      const truncatedText = text.length > this.maxMessageLength 
        ? text.substring(0, this.maxMessageLength - 3) + '...'
        : text;

      const message = await client.createTextMessage(truncatedText);
      await message.setFinalised(true).setBlockLevelMarkdown(true);
      await client.sendMessage(message);
      
      // Update session if exists
      if (chatId) {
        const session = this.clientSessions.get(chatId);
        if (session) {
          session.lastActivity = Date.now();
          session.messageHistory.push({
            role: 'assistant',
            content: truncatedText
          });
        }
      }
      
      logger.info('Message sent to OpenChat successfully');
    } catch (error) {
      logger.error({ error }, 'Error sending message to OpenChat');
    }
  }

  async sendImageMessage(client: BotClient, imageData: Uint8Array, mimeType: string, width: number, height: number, chatId?: string) {
    try {
      const message = await client.createImageMessage(imageData, mimeType, width, height);
      await message.setFinalised(true);
      await client.sendMessage(message);
      
      // Update session if exists
      if (chatId) {
        const session = this.clientSessions.get(chatId);
        if (session) {
          session.lastActivity = Date.now();
        }
      }
      
      logger.info('Image message sent to OpenChat successfully');
    } catch (error) {
      logger.error({ error }, 'Error sending image message to OpenChat');
    }
  }

  async addReaction(client: BotClient, messageId: string, reaction: string, chatId?: string) {
    try {
      await client.addReaction(messageId, reaction);
      
      // Update session if exists
      if (chatId) {
        const session = this.clientSessions.get(chatId);
        if (session) {
          session.lastActivity = Date.now();
        }
      }
      
      logger.info('Reaction added to OpenChat message');
    } catch (error) {
      logger.error({ error }, 'Error adding reaction to OpenChat message');
    }
  }

  async getChatSummary(chatId: string) {
    const session = this.clientSessions.get(chatId);
    if (session) {
      try {
        return await session.client.chatSummary();
      } catch (error) {
        logger.error({ error }, 'Error getting chat summary');
        return null;
      }
    }
    return null;
  }

  async getChatEvents(chatId: string, maxEvents: number = 20) {
    const session = this.clientSessions.get(chatId);
    if (session) {
      try {
        const chatSummary = await session.client.chatSummary();
        if (chatSummary.kind !== 'error') {
          return await session.client.chatEvents({
            kind: 'chat_events_page',
            ascending: false,
            startEventIndex: chatSummary.latestEventIndex,
            maxEvents,
            maxMessages: maxEvents,
          });
        }
      } catch (error) {
        logger.error({ error }, 'Error getting chat events');
      }
    }
    return null;
  }

  static async start(runtime: IAgentRuntime) {
    logger.info('*** Starting Enhanced OpenChat service ***');
    const service = new EnhancedOpenChatService(runtime);
    
    const port = parseInt(process.env.OPENCHAT_WEBHOOK_PORT || '3001');
    service.server = service.app.listen(port, () => {
      logger.info(`Enhanced OpenChat webhook server running on port ${port}`);
    });
    
    return service;
  }

  static async stop(runtime: IAgentRuntime) {
    logger.info('*** Stopping Enhanced OpenChat service ***');
    const service = runtime.getService(EnhancedOpenChatService.serviceType) as EnhancedOpenChatService;
    if (service && service.server) {
      service.server.close();
      service.clientSessions.clear();
    }
  }

  async stop() {
    logger.info('*** Stopping Enhanced OpenChat service instance ***');
    if (this.server) {
      this.server.close();
    }
    this.clientSessions.clear();
  }
}

/**
 * Enhanced action to send a text message to OpenChat
 */
const sendMessageAction: Action = {
  name: 'SEND_OPENCHAT_MESSAGE',
  similes: ['SEND_MESSAGE', 'REPLY_TO_OPENCHAT', 'CHAT_MESSAGE'],
  description: 'Sends a text message to OpenChat with enhanced features',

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
      const openchatService = runtime.getService(EnhancedOpenChatService.serviceType) as EnhancedOpenChatService;
      if (!openchatService) {
        throw new Error('Enhanced OpenChat service not available');
      }

      const text = message.content.text;
      const chatId = message.roomId;

      // Get client session
      const session = openchatService['clientSessions'].get(chatId || 'default');
      
      if (session) {
        await openchatService.sendMessage(session.client, text, chatId);
      } else {
        logger.warn(`No active session found for chat ${chatId}`);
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
          chatId: chatId,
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
 * Action to get chat information
 */
const getChatInfoAction: Action = {
  name: 'GET_OPENCHAT_INFO',
  similes: ['GET_CHAT_INFO', 'CHAT_SUMMARY'],
  description: 'Gets information about the current OpenChat conversation',

  validate: async (runtime: IAgentRuntime, message: Memory, state: State): Promise<boolean> => {
    return true; // Always valid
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
      const openchatService = runtime.getService(EnhancedOpenChatService.serviceType) as EnhancedOpenChatService;
      if (!openchatService) {
        throw new Error('Enhanced OpenChat service not available');
      }

      const chatId = message.roomId;
      const chatSummary = await openchatService.getChatSummary(chatId || 'default');

      let responseText = 'OpenChat information retrieved';
      if (chatSummary && chatSummary.kind !== 'error') {
        responseText = `Chat ID: ${chatId}, Latest Event Index: ${chatSummary.latestEventIndex}`;
      }

      const responseContent: Content = {
        text: responseText,
        actions: ['GET_OPENCHAT_INFO'],
        source: 'openchat',
      };

      await callback(responseContent);

      return {
        text: responseText,
        values: {
          success: true,
          chatId: chatId,
          chatSummary: chatSummary,
        },
        data: {
          actionName: 'GET_OPENCHAT_INFO',
          chatId: chatId,
          timestamp: Date.now(),
        },
        success: true,
      };
    } catch (error) {
      logger.error({ error }, 'Error in GET_OPENCHAT_INFO action');

      return {
        text: 'Failed to get OpenChat information',
        values: {
          success: false,
          error: 'INFO_GET_FAILED',
        },
        data: {
          actionName: 'GET_OPENCHAT_INFO',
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
          text: 'Get information about this OpenChat conversation',
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Chat ID: chat123, Latest Event Index: 456',
          actions: ['GET_OPENCHAT_INFO'],
        },
      },
    ],
  ],
};

/**
 * Enhanced provider for OpenChat information
 */
const enhancedOpenChatProvider: Provider = {
  name: 'ENHANCED_OPENCHAT_PROVIDER',
  description: 'Enhanced provider for OpenChat chat information with session management',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State
  ): Promise<ProviderResult> => {
    try {
      const openchatService = runtime.getService(EnhancedOpenChatService.serviceType) as EnhancedOpenChatService;
      if (!openchatService) {
        return {
          text: 'Enhanced OpenChat service not available',
          values: {},
          data: {},
        };
      }

      const chatId = message.roomId;
      const session = openchatService['clientSessions'].get(chatId || 'default');

      if (session) {
        const chatSummary = await openchatService.getChatSummary(chatId || 'default');
        
        return {
          text: `OpenChat session active for chat ${chatId}. Message history: ${session.messageHistory.length} messages.`,
          values: {
            chatId: chatId,
            connected: true,
            messageCount: session.messageHistory.length,
            lastActivity: session.lastActivity,
            aiEnabled: openchatService['enableAIResponses'],
          },
          data: {
            session: {
              chatId: session.chatId,
              messageCount: session.messageHistory.length,
              lastActivity: session.lastActivity,
            },
            chatSummary: chatSummary,
          },
        };
      }

      return {
        text: 'No active OpenChat session found',
        values: {
          chatId: chatId,
          connected: false,
        },
        data: {},
      };
    } catch (error) {
      logger.error({ error }, 'Error in Enhanced OpenChat provider');
      return {
        text: 'Error retrieving OpenChat information',
        values: {},
        data: { error: error instanceof Error ? error.message : String(error) },
      };
    }
  },
};

/**
 * Enhanced OpenChat plugin
 */
const enhancedPlugin: Plugin = {
  name: 'enhanced-openchat',
  description: 'Enhanced ElizaOS plugin for OpenChat integration with AI support',
  priority: 100,
  config: {
    OC_PUBLIC: process.env.OC_PUBLIC,
    IC_HOST: process.env.IC_HOST,
    IDENTITY_PRIVATE: process.env.IDENTITY_PRIVATE,
    STORAGE_INDEX_CANISTER: process.env.STORAGE_INDEX_CANISTER,
    OPENCHAT_WEBHOOK_SECRET: process.env.OPENCHAT_WEBHOOK_SECRET,
    OPENCHAT_WEBHOOK_PORT: process.env.OPENCHAT_WEBHOOK_PORT,
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    ENABLE_AI_RESPONSES: process.env.ENABLE_AI_RESPONSES,
    MAX_MESSAGE_LENGTH: process.env.MAX_MESSAGE_LENGTH,
  },

  async init(config: Record<string, string>) {
    logger.info('*** Initializing Enhanced OpenChat plugin ***');
    try {
      const validatedConfig = await configSchema.parseAsync(config);

      // Set all environment variables
      for (const [key, value] of Object.entries(validatedConfig)) {
        if (value) process.env[key] = value;
      }

      logger.info('Enhanced OpenChat plugin initialized successfully');
      logger.info(`AI responses enabled: ${validatedConfig.ENABLE_AI_RESPONSES}`);
      logger.info(`OpenAI configured: ${!!validatedConfig.OPENAI_API_KEY}`);
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new Error(
          `Invalid Enhanced OpenChat plugin configuration: ${error.errors.map((e) => e.message).join(', ')}`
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
        res.json({ message: 'Webhook handled by Enhanced OpenChat service' });
      },
    },
    {
      name: 'openchat-health',
      path: '/openchat/health',
      type: 'GET',
      handler: async (req: Request, res: Response) => {
        res.json({ status: 'healthy', service: 'enhanced-openchat' });
      },
    },
    {
      name: 'openchat-chat-history',
      path: '/openchat/chat/:chatId/history',
      type: 'GET',
      handler: async (req: Request, res: Response) => {
        res.json({ message: 'Chat history handled by Enhanced OpenChat service' });
      },
    },
  ],

  events: {
    MESSAGE_RECEIVED: [
      async (params) => {
        logger.info('MESSAGE_RECEIVED event in Enhanced OpenChat plugin');
      },
    ],
  },

  services: [EnhancedOpenChatService],
  actions: [sendMessageAction, getChatInfoAction],
  providers: [enhancedOpenChatProvider],
};

export default enhancedPlugin;