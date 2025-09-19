/**
 * Improved OpenChat Service based on actual OpenChat bot examples
 * This follows the patterns from open-chat-labs/open-chat-bots examples
 */

import {
  Service,
  IAgentRuntime,
  logger,
  Memory,
  UUID,
} from '@elizaos/core';
import express from 'express';
import type { Server } from 'http';
import { randomUUID } from 'crypto';
import type {
  OpenChatConfig,
  OpenChatBotClient,
  OpenChatBotFactory,
  OpenChatServiceState,
} from './types';

/**
 * Helper functions for OpenChat responses (based on examples)
 */
export const success = (message: any) => ({
  success: true,
  message,
});

export const argumentsInvalid = () => ({
  error: 'Invalid arguments provided',
  code: 'INVALID_ARGUMENTS',
});

export const ephemeralMessage = (text: string) => ({
  ephemeral: true,
  text,
});

/**
 * Improved OpenChat Service following actual bot patterns
 */
export class ImprovedOpenChatService extends Service {
  static override serviceType = 'openchat';

  override capabilityDescription =
    'OpenChat bot service following real-world patterns from open-chat-labs examples';

  private state: OpenChatServiceState = {
    isConnected: false,
    activeConnections: new Map(),
  };

  private openChatConfig: OpenChatConfig;
  private app: express.Application;
  private server?: Server;

  constructor(runtime: IAgentRuntime, config?: OpenChatConfig) {
    super(runtime);
    
    this.openChatConfig = config || {
      openchatPublicKey: process.env.OC_PUBLIC!,
      icHost: process.env.IC_HOST!,
      identityPrivateKey: process.env.IDENTITY_PRIVATE!,
      openStorageCanisterId: process.env.STORAGE_INDEX_CANISTER!,
      botPort: parseInt(process.env.OPENCHAT_BOT_PORT || '3001'),
    };
    
    this.app = express();
    this.setupExpressApp();
  }

  private setupExpressApp(): void {
    this.app.use(express.json());
    
    // Middleware to create bot client (following OpenChat patterns)
    this.app.use(async (req: any, res: any, next: any) => {
      if (req.path.startsWith('/api/openchat') && req.method === 'POST') {
        try {
          if (req.body.jwt && this.state.factory) {
            const client = await this.state.factory.createClientFromCommandJwt(req.body.jwt);
            req.botClient = client;
            logger.debug(`Created bot client for command: ${client.command}`);
          }
        } catch (error) {
          logger.error('Failed to create bot client:', error instanceof Error ? error.message : String(error));
          return res.status(401).json({ error: 'Invalid JWT token' });
        }
      }
      next();
    });

    // Main command execution endpoint (like album example)
    this.app.post('/execute_command', async (req: any, res: any) => {
      await this.handleExecuteCommand(req, res);
    });

    // Notification endpoint for events
    this.app.post('/notify', async (req: any, res: any) => {
      await this.handleNotify(req, res);
    });

    // Health check
    this.app.get('/health', (req: any, res: any) => {
      res.json({
        status: 'healthy',
        service: 'openchat-eliza-bot',
        timestamp: new Date().toISOString(),
        connected: this.state.isConnected,
      });
    });
  }

  /**
   * Handle command execution (following album example pattern)
   */
  private async handleExecuteCommand(req: any, res: any): Promise<void> {
    try {
      const client: OpenChatBotClient = req.botClient;
      
      if (!client) {
        return res.status(400).json(argumentsInvalid());
      }

      logger.info(`Processing OpenChat command: ${client.command}`);

      // Step 1: Extract arguments (following example patterns)
      const messageArg = client.stringArg('message');
      const queryArg = client.stringArg('query');
      const userInput = messageArg || queryArg || client.command;

      if (!userInput) {
        return res.status(400).json(argumentsInvalid());
      }

      // Step 2: Send immediate placeholder response (like Spotify example)
      const placeholder = await client.createTextMessage(
        false,
        `Processing your request: "${userInput}"...`
      );

      // Send to OpenChat backend
      client.sendMessage(placeholder).catch((err) => 
        logger.error('Failed to send placeholder message:', err)
      );

      // Return to frontend immediately
      res.status(200).json(success(placeholder));

      // Step 3: Process with ElizaOS in background
      this.processWithElizaInBackground(client, userInput, client.chatId, client.userId);

    } catch (error) {
      logger.error('Error in execute_command:', error instanceof Error ? error.message : String(error));
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  /**
   * Background processing with ElizaOS (async)
   */
  private async processWithElizaInBackground(
    client: OpenChatBotClient,
    userInput: string,
    chatId: UUID,
    userId: UUID
  ): Promise<void> {
    try {
      // Create ElizaOS memory object
      const memory: Memory = {
        id: randomUUID() as UUID,
        entityId: userId,
        agentId: this.runtime.agentId,
        content: {
          text: userInput,
          source: 'openchat',
          metadata: {
            chatId,
            platform: 'openchat',
            command: client.command,
          },
        },
        roomId: chatId,
        createdAt: Date.now(),
      };

      // Process with ElizaOS (simplified for now)
      const response = await this.generateElizaResponse(memory);

      // Send final response to OpenChat
      await client.sendTextMessage(true, response);

      logger.info(`Completed processing for command: ${client.command}`);

    } catch (error) {
      logger.error('Error in background processing:', error instanceof Error ? error.message : String(error));
      
      // Send error message to user
      try {
        await client.sendTextMessage(
          true, 
          'Sorry, I encountered an error processing your request. Please try again.'
        );
      } catch (sendError) {
        logger.error('Failed to send error message:', sendError instanceof Error ? sendError.message : String(sendError));
      }
    }
  }

  /**
   * Generate response using ElizaOS
   */
  private async generateElizaResponse(memory: Memory): Promise<string> {
    try {
      // This would integrate with ElizaOS's actual processing pipeline
      // For now, we'll provide a smart response based on the input
      
      const input = (memory.content.text || '').toLowerCase();
      
      // Handle common patterns
      if (input.includes('hello') || input.includes('hi')) {
        return `Hello! I'm an AI agent powered by ElizaOS, running on OpenChat. How can I help you today?`;
      }
      
      if (input.includes('help')) {
        return `I can help you with various tasks! Try asking me questions, having conversations, or use commands like:
• /status - Check my status
• /echo [message] - Echo back your message
• Just chat with me naturally!`;
      }

      if (input.includes('status')) {
        return `I'm online and ready! Connected to OpenChat via ElizaOS plugin. Active connections: ${this.state.activeConnections.size}`;
      }

      if (input.startsWith('/echo ')) {
        const echoText = input.substring(6);
        return `You said: ${echoText}`;
      }

      // Default AI response
      return `I received your message: "${memory.content.text}". As an AI agent on OpenChat, I'm here to help! What would you like to know or discuss?`;

    } catch (error) {
      logger.error('Error generating ElizaOS response:', error instanceof Error ? error.message : String(error));
      return 'I apologize, but I encountered an error processing your request.';
    }
  }

  /**
   * Handle notification events
   */
  private async handleNotify(req: any, res: any): Promise<void> {
    try {
      const eventData = req.body;
      logger.info(`Received OpenChat event: ${eventData.type}`);

      // Process different event types
      switch (eventData.type) {
        case 'user_joined':
          await this.handleUserJoined(eventData);
          break;
        case 'user_left':
          await this.handleUserLeft(eventData);
          break;
        case 'message_received':
          await this.handleMessageReceived(eventData);
          break;
        case 'bot_installed':
          await this.handleBotInstalled(eventData);
          break;
        default:
          logger.debug(`Unhandled event type: ${eventData.type}`);
      }

      res.status(200).json({ success: true });

    } catch (error) {
      logger.error('Error handling notification:', error instanceof Error ? error.message : String(error));
      res.status(500).json({ error: 'Failed to process notification' });
    }
  }

  /**
   * Event handlers
   */
  private async handleUserJoined(eventData: any): Promise<void> {
    logger.info(`User joined: ${eventData.userId} in chat ${eventData.chatId}`);
    // Could send welcome message if configured
  }

  private async handleUserLeft(eventData: any): Promise<void> {
    logger.info(`User left: ${eventData.userId} from chat ${eventData.chatId}`);
  }

  private async handleMessageReceived(eventData: any): Promise<void> {
    logger.info(`Message received in chat ${eventData.chatId}`);
    // Could process non-command messages here
  }

  private async handleBotInstalled(eventData: any): Promise<void> {
    logger.info(`Bot installed in chat ${eventData.chatId}`);
    
    // Send welcome message when bot is installed
    if (this.state.factory) {
      try {
        const client = await this.state.factory.createClientInAutonomousContext({
          scope: eventData.chatId,
          apiGatewayUrl: this.openChatConfig.icHost,
        });

        await client.sendTextMessage(
          true,
          `🎉 Hello! I'm an AI agent powered by ElizaOS. I'm now available in this chat!\n\nTry:\n• Chatting with me naturally\n• /help - See available commands\n• /status - Check my status`
        );
      } catch (error) {
        logger.error('Failed to send welcome message:', error instanceof Error ? error.message : String(error));
      }
    }
  }

  /**
   * Service lifecycle methods
   */
  static override async start(runtime: IAgentRuntime): Promise<Service> {
    logger.info('Starting Improved OpenChat service');
    
    // Validate configuration
    const requiredEnvVars = ['OC_PUBLIC', 'IC_HOST', 'IDENTITY_PRIVATE', 'STORAGE_INDEX_CANISTER'];
    const missing = requiredEnvVars.filter(env => !process.env[env]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    const service = new ImprovedOpenChatService(runtime);
    await service.initialize();
    
    return service as unknown as Service;
  }

  static override async stop(runtime: IAgentRuntime): Promise<void> {
    logger.info('Stopping Improved OpenChat service');
    const service = runtime.getService(ImprovedOpenChatService.serviceType) as unknown as ImprovedOpenChatService;
    if (service) {
      await service.stop();
    }
  }

  private async initialize(): Promise<void> {
    try {
      // Initialize OpenChat bot factory
      let BotClientFactory;
      try {
        const openChatModule = await import('@open-ic/openchat-botclient-ts');
        BotClientFactory = openChatModule.BotClientFactory;
        logger.info('Using real OpenChat bot client');
      } catch (importError) {
        logger.warn('OpenChat bot client not available, using mock client');
        const mockModule = await import('./mock-client');
        BotClientFactory = mockModule.BotClientFactory;
      }
      
      this.state.factory = new BotClientFactory({
        openchatPublicKey: this.openChatConfig.openchatPublicKey,
        icHost: this.openChatConfig.icHost,
        identityPrivateKey: this.openChatConfig.identityPrivateKey,
        openStorageCanisterId: this.openChatConfig.openStorageCanisterId,
      }) as OpenChatBotFactory;

      // Start Express server
      this.server = this.app.listen(this.openChatConfig.botPort, () => {
        logger.info(`OpenChat bot server listening on port ${this.openChatConfig.botPort}`);
        logger.info('Bot endpoints:');
        logger.info(`  • POST /execute_command - Handle bot commands`);
        logger.info(`  • POST /notify - Handle OpenChat events`);
        logger.info(`  • GET /health - Health check`);
        this.state.isConnected = true;
      });

    } catch (error) {
      logger.error('Failed to initialize OpenChat service:', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  override async stop(): Promise<void> {
    logger.info('OpenChat service stopping');
    
    if (this.server) {
      this.server.close();
    }
    
    this.state.isConnected = false;
    this.state.activeConnections.clear();
    
    logger.info('OpenChat service stopped');
  }

  /**
   * Public API for sending autonomous messages
   */
  async sendAutonomousMessage(chatId: UUID, text: string): Promise<void> {
    try {
      if (!this.state.factory) {
        throw new Error('OpenChat factory not initialized');
      }

      const client = await this.state.factory.createClientInAutonomousContext({
        scope: chatId,
        apiGatewayUrl: this.openChatConfig.icHost,
      });

      await client.sendTextMessage(true, text);
      logger.info(`Sent autonomous message to chat ${chatId}`);

    } catch (error) {
      logger.error('Failed to send autonomous message:', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  getConnectionStatus(): { connected: boolean; activeConnections: number } {
    return {
      connected: this.state.isConnected,
      activeConnections: this.state.activeConnections.size,
    };
  }
}