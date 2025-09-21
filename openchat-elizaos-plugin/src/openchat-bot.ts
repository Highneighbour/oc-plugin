import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { BotClientFactory } from '@open-ic/openchat-botclient-ts';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { OpenChatConfig, OpenChatCommand, OpenChatResponse, OpenChatBotClient } from './types';

export class OpenChatBot {
  private factory: BotClientFactory;
  private server: express.Application;
  private config: OpenChatConfig;
  private elizaosApiUrl: string;

  constructor(config: OpenChatConfig) {
    this.config = config;
    this.elizaosApiUrl = config.elizaosApiUrl || 'http://localhost:3001';
    
    // Initialize BotClientFactory
    this.factory = new BotClientFactory({
      openchatPublicKey: config.openchatPublicKey,
      icHost: config.icHost,
      identityPrivateKey: config.identityPrivateKey,
      openStorageCanisterId: config.openStorageCanisterId,
    });

    // Initialize Express server
    this.server = express();
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.server.use(helmet());
    this.server.use(cors());
    this.server.use(express.json());
    this.server.use(express.urlencoded({ extended: true }));
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.server.get('/health', (req: Request, res: Response) => {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    });

    // Main command execution endpoint
    this.server.post('/execute_command', async (req: Request, res: Response) => {
      try {
        const { encodedJwt } = req.body;
        
        if (!encodedJwt) {
          return res.status(400).json({ error: 'JWT token required' });
        }

        // Create client from JWT
        const client = this.factory.createClientFromJwt(encodedJwt);
        
        // Extract command information
        const command = this.extractCommandFromJwt(encodedJwt);
        
        // Process command with ElizaOS
        const response = await this.processCommandWithElizaOS(command, client);
        
        res.status(200).json(response);
      } catch (error) {
        console.error('Error processing command:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    });

    // Webhook endpoint for incoming messages
    this.server.post('/webhook', async (req: Request, res: Response) => {
      try {
        const message = req.body;
        await this.processIncomingMessage(message);
        res.status(200).json({ success: true });
      } catch (error) {
        console.error('Error processing webhook:', error);
        res.status(500).json({ error: 'Internal server error' });
      }
    });
  }

  private extractCommandFromJwt(jwt: string): OpenChatCommand {
    // This is a simplified extraction - in reality, you'd decode the JWT properly
    // For now, we'll assume the command structure
    try {
      const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64').toString());
      return {
        command: payload.command || 'chat',
        args: payload.args || [],
        userId: payload.userId || 'unknown',
        chatId: payload.chatId || 'unknown',
        messageId: payload.messageId || uuidv4()
      };
    } catch (error) {
      console.error('Error extracting command from JWT:', error);
      return {
        command: 'chat',
        args: [],
        userId: 'unknown',
        chatId: 'unknown',
        messageId: uuidv4()
      };
    }
  }

  private async processCommandWithElizaOS(
    command: OpenChatCommand, 
    client: any
  ): Promise<OpenChatResponse> {
    try {
      // Send typing indicator
      await client.sendTyping(command.chatId);

      // Prepare message for ElizaOS
      const message = {
        id: command.messageId,
        content: command.args.join(' ') || command.command,
        senderId: command.userId,
        senderName: 'OpenChat User',
        chatId: command.chatId,
        timestamp: Date.now(),
        messageType: 'text' as const
      };

      // Send to ElizaOS API
      const elizaosResponse = await axios.post(
        `${this.elizaosApiUrl}/api/process-message`,
        {
          message,
          context: {
            platform: 'openchat',
            chatId: command.chatId,
            userId: command.userId
          }
        },
        {
          timeout: 30000,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      // Send response back to OpenChat
      if (elizaosResponse.data && elizaosResponse.data.response) {
        await client.sendMessage(elizaosResponse.data.response, command.chatId);
      }

      return {
        success: true,
        message: 'Command processed successfully',
        data: elizaosResponse.data
      };
    } catch (error) {
      console.error('Error processing command with ElizaOS:', error);
      
      // Send error message to user
      try {
        await client.sendMessage(
          'Sorry, I encountered an error processing your request. Please try again.',
          command.chatId
        );
      } catch (sendError) {
        console.error('Error sending error message:', sendError);
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  private async processIncomingMessage(message: any): Promise<void> {
    try {
      // Process incoming message with ElizaOS
      await axios.post(
        `${this.elizaosApiUrl}/api/process-message`,
        {
          message,
          context: {
            platform: 'openchat',
            chatId: message.chatId,
            userId: message.senderId
          }
        }
      );
    } catch (error) {
      console.error('Error processing incoming message:', error);
    }
  }

  public async start(): Promise<void> {
    const port = this.config.botPort || 3000;
    
    return new Promise((resolve) => {
      this.server.listen(port, () => {
        console.log(`OpenChat bot server running on port ${port}`);
        console.log(`ElizaOS API URL: ${this.elizaosApiUrl}`);
        resolve();
      });
    });
  }

  public async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.server.close(() => {
        console.log('OpenChat bot server stopped');
        resolve();
      });
    });
  }

  public getBotClient(): OpenChatBotClient {
    return {
      sendMessage: async (message: string, chatId?: string) => {
        // Implementation for sending messages
        console.log(`Sending message: ${message} to chat: ${chatId}`);
      },
      sendTyping: async (chatId: string) => {
        // Implementation for sending typing indicator
        console.log(`Sending typing indicator to chat: ${chatId}`);
      },
      getChatInfo: async (chatId: string) => {
        // Implementation for getting chat info
        return { chatId, name: 'OpenChat Chat' };
      },
      getUserInfo: async (userId: string) => {
        // Implementation for getting user info
        return { userId, name: 'OpenChat User' };
      }
    };
  }
}