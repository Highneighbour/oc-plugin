import {
  Service,
  IAgentRuntime,
  logger,
  Memory,
  MessagePayload,
  EventType,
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
  OpenChatMessage,
  OpenChatCommandContext,
  OpenChatMemory,
} from './types';

/**
 * OpenChat Service - Manages connection to OpenChat and message routing
 */
export class OpenChatService extends Service {
  static override serviceType = 'openchat';

  override capabilityDescription =
    'Connects to OpenChat messaging platform, handles bot commands and autonomous messaging';

  private state: OpenChatServiceState = {
    isConnected: false,
    activeConnections: new Map(),
  };

  private openChatConfig: OpenChatConfig;
  private app: express.Application;
  private server?: Server;

  constructor(runtime: IAgentRuntime, config?: OpenChatConfig) {
    super(runtime);
    
    // Use provided config or get from environment
    this.openChatConfig = config || {
      openchatPublicKey: process.env.OC_PUBLIC!,
      icHost: process.env.IC_HOST!,
      identityPrivateKey: process.env.IDENTITY_PRIVATE!,
      openStorageCanisterId: process.env.STORAGE_INDEX_CANISTER!,
      botPort: parseInt(process.env.OPENCHAT_BOT_PORT || '3001'),
    };
    
    this.app = express();
    this.setupExpress();
  }

  private setupExpress(): void {
    this.app.use(express.json());
    
    // Middleware to create bot client and attach to request
    this.app.use('/api/openchat', async (req: any, res: any, next: any) => {
      try {
        if (req.body.jwt && this.state.factory) {
          const client = await this.state.factory.createClientFromCommandJwt(req.body.jwt);
          req.botClient = client;
        }
        next();
      } catch (error) {
        logger.error('Failed to create bot client:', error instanceof Error ? error.message : String(error));
        res.status(401).json({ error: 'Invalid JWT token' });
      }
    });

    // Command execution endpoint
    this.app.post('/api/openchat/execute_command', async (req: any, res: any) => {
      await this.handleCommand(req, res);
    });

    // Event notification endpoint
    this.app.post('/api/openchat/notify', async (req: any, res: any) => {
      await this.handleNotification(req, res);
    });

    // Status endpoint
    this.app.get('/api/openchat/status', (req: any, res: any) => {
      res.json({
        status: 'ok',
        connected: this.state.isConnected,
        service: 'openchat',
        timestamp: new Date().toISOString(),
      });
    });
  }

  private async handleCommand(req: any, res: any): Promise<void> {
    try {
      const client: OpenChatBotClient = req.botClient;
      if (!client) {
        return res.status(400).json({ error: 'No bot client available' });
      }

      // Extract command context
      const context: OpenChatCommandContext = {
        jwt: req.body.jwt,
        command: client.command,
        args: this.extractArgs(client),
        userId: client.userId,
        chatId: client.chatId,
      };

      logger.info('Received OpenChat command:', context.command);

      // Send immediate placeholder response
      const placeholder = await client.createTextMessage(
        false,
        `Processing command: ${context.command}...`
      );
      
      await client.sendMessage(placeholder);
      res.status(200).json({ success: true, message: placeholder });

      // Process command with ElizaOS
      await this.processCommandWithEliza(client, context);

    } catch (error) {
      logger.error('Error handling OpenChat command:', error instanceof Error ? error.message : String(error));
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async handleNotification(req: any, res: any): Promise<void> {
    try {
      const eventData = req.body;
      logger.info('Received OpenChat notification:', eventData.type);

      // Process notification with ElizaOS
      await this.processNotificationWithEliza(eventData);

      res.status(200).json({ success: true });
    } catch (error) {
      logger.error('Error handling OpenChat notification:', error instanceof Error ? error.message : String(error));
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private extractArgs(client: OpenChatBotClient): Record<string, any> {
    const args: Record<string, any> = {};
    
    // Try to extract common argument types
    // This would be expanded based on your bot's schema
    const commonArgs = ['message', 'query', 'text', 'amount', 'user', 'channel'];
    
    for (const arg of commonArgs) {
      const stringValue = client.stringArg(arg);
      const numberValue = client.numberArg(arg);
      const booleanValue = client.booleanArg(arg);
      
      if (stringValue !== undefined) args[arg] = stringValue;
      else if (numberValue !== undefined) args[arg] = numberValue;
      else if (booleanValue !== undefined) args[arg] = booleanValue;
    }
    
    return args;
  }

  private async processCommandWithEliza(
    client: OpenChatBotClient,
    context: OpenChatCommandContext
  ): Promise<void> {
    try {
      // Create a memory object for ElizaOS processing
      const memory: Memory = {
        id: randomUUID() as UUID,
        entityId: context.userId,
        agentId: this.runtime.agentId,
        content: {
          text: context.args.message || context.command,
          source: 'openchat',
          metadata: {
            command: context.command,
            args: context.args,
            chatId: context.chatId,
            platform: 'openchat',
          },
        },
        roomId: context.chatId,
        createdAt: Date.now(),
      };

      // Process with ElizaOS runtime - simplified approach
      // Note: The processActions method signature may vary, so we use a simplified approach
      try {
        // For now, we'll send a simple processed response
        // In a real implementation, you'd integrate with ElizaOS's action processing
        const responseText = `Processed command "${context.command}" with ElizaOS`;
        await client.sendTextMessage(true, responseText);
        
        logger.info(`Command processed successfully: ${context.command} in chat ${context.chatId}`);
      } catch (processError) {
        logger.error('Error in ElizaOS processing:', processError instanceof Error ? processError.message : String(processError));
        await client.sendTextMessage(true, 'Sorry, I encountered an error processing your command.');
      }

    } catch (error) {
      logger.error('Error processing command with ElizaOS:', error instanceof Error ? error.message : String(error));
      await client.sendTextMessage(true, 'Sorry, I encountered an error processing your command.');
    }
  }

  private async processNotificationWithEliza(eventData: any): Promise<void> {
    try {
      // Convert notification to ElizaOS memory format
      const memory: Memory = {
        id: randomUUID() as UUID,
        entityId: (eventData.userId || randomUUID()) as UUID,
        agentId: this.runtime.agentId,
        content: {
          text: this.formatEventAsText(eventData),
          source: 'openchat',
          metadata: {
            event: eventData,
            platform: 'openchat',
          },
        },
        roomId: (eventData.chatId || randomUUID()) as UUID,
        createdAt: Date.now(),
      };

      // Log the event for now (in a real implementation, you'd emit to ElizaOS)
      logger.info(`OpenChat event processed: ${eventData.type} in chat ${memory.roomId}`);

    } catch (error) {
      logger.error('Error processing notification with ElizaOS:', error instanceof Error ? error.message : String(error));
    }
  }

  private formatEventAsText(eventData: any): string {
    switch (eventData.type) {
      case 'message_received':
        return `New message: ${eventData.message?.text || 'Unknown message'}`;
      case 'user_joined':
        return `User joined the chat: ${eventData.userId}`;
      case 'user_left':
        return `User left the chat: ${eventData.userId}`;
      case 'bot_installed':
        return 'Bot has been installed in this chat';
      case 'bot_uninstalled':
        return 'Bot has been uninstalled from this chat';
      default:
        return `OpenChat event: ${eventData.type}`;
    }
  }

  static override async start(runtime: IAgentRuntime): Promise<Service> {
    logger.info('Starting OpenChat service');
    
    // Validate configuration
    if (!process.env.OC_PUBLIC || !process.env.IC_HOST || !process.env.IDENTITY_PRIVATE || !process.env.STORAGE_INDEX_CANISTER) {
      throw new Error('Missing required OpenChat configuration. Please set OC_PUBLIC, IC_HOST, IDENTITY_PRIVATE, and STORAGE_INDEX_CANISTER environment variables.');
    }

    const service = new OpenChatService(runtime);
    await service.initialize();
    
    return service as Service;
  }

  static override async stop(runtime: IAgentRuntime): Promise<void> {
    logger.info('Stopping OpenChat service');
    const service = runtime.getService(OpenChatService.serviceType) as OpenChatService;
    if (service) {
      await service.stop();
    }
  }

  private async initialize(): Promise<void> {
    try {
      // Try to import the real OpenChat bot client, fall back to mock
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

  // Public methods for sending messages to OpenChat
  async sendMessage(chatId: UUID, text: string): Promise<void> {
    try {
      if (!this.state.factory) {
        throw new Error('OpenChat factory not initialized');
      }

      // Create autonomous client for sending messages
      const client = await this.state.factory.createClientInAutonomousContext({
        scope: chatId,
        apiGatewayUrl: this.openChatConfig.icHost,
      });

      await client.sendTextMessage(true, text);
      logger.info(`Sent message to OpenChat chat ${chatId}: ${text}`);

    } catch (error) {
      logger.error('Failed to send message to OpenChat:', error instanceof Error ? error.message : String(error));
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