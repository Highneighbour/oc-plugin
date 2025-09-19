/**
 * OpenChat Bot Example - Following open-chat-labs/open-chat-bots patterns
 * This demonstrates how to create a full OpenChat bot using the improved plugin
 */

import express from 'express';
import { improvedOpenChatPlugin } from '../src/improved-plugin';
import { ImprovedOpenChatService } from '../src/improved-service';
import { logger } from '@elizaos/core';

/**
 * Example OpenChat Bot Server
 * This follows the pattern from the album example and other OpenChat bots
 */
export class OpenChatBotServer {
  private app: express.Application;
  private server?: any;

  constructor() {
    this.app = express();
    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(express.json());
    
    // CORS for development
    this.app.use((req, res, next) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Headers', 'Content-Type');
      next();
    });

    // Request logging
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`, {
        body: req.body,
        headers: req.headers,
      });
      next();
    });
  }

  private setupRoutes(): void {
    // Main command execution endpoint (like album example)
    this.app.post('/execute_command', async (req, res) => {
      try {
        logger.info('Received execute_command request');
        
        // This would typically be handled by the OpenChat service
        // but we're showing the pattern here
        const { jwt } = req.body;
        
        if (!jwt) {
          return res.status(400).json({
            error: 'JWT token is required',
            code: 'MISSING_JWT'
          });
        }

        // In a real implementation, this would be handled by the service
        res.status(200).json({
          success: true,
          message: 'Command processed successfully',
          timestamp: new Date().toISOString(),
        });

      } catch (error) {
        logger.error('Error in execute_command:', error);
        res.status(500).json({
          error: 'Internal server error',
          code: 'INTERNAL_ERROR'
        });
      }
    });

    // Event notification endpoint
    this.app.post('/notify', async (req, res) => {
      try {
        logger.info('Received notification');
        
        const eventData = req.body;
        logger.info(`Processing event: ${eventData.type}`);

        // Process the event
        await this.handleNotification(eventData);

        res.status(200).json({
          success: true,
          processed: true,
        });

      } catch (error) {
        logger.error('Error in notify:', error);
        res.status(500).json({
          error: 'Failed to process notification'
        });
      }
    });

    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        service: 'openchat-eliza-bot',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
      });
    });

    // Root endpoint with bot info
    this.app.get('/', (req, res) => {
      res.json({
        name: 'OpenChat ElizaOS Bot',
        description: 'AI agent powered by ElizaOS for OpenChat',
        endpoints: {
          execute_command: 'POST /execute_command',
          notify: 'POST /notify',
          health: 'GET /health',
        },
        documentation: 'See README.md for setup instructions',
      });
    });
  }

  private async handleNotification(eventData: any): Promise<void> {
    switch (eventData.type) {
      case 'user_joined':
        logger.info(`User ${eventData.userId} joined chat ${eventData.chatId}`);
        // Could send welcome message
        break;
        
      case 'user_left':
        logger.info(`User ${eventData.userId} left chat ${eventData.chatId}`);
        break;
        
      case 'message_received':
        logger.info(`New message in chat ${eventData.chatId}`);
        // Could process non-command messages
        break;
        
      case 'bot_installed':
        logger.info(`Bot installed in chat ${eventData.chatId}`);
        // Send welcome message
        break;
        
      default:
        logger.debug(`Unhandled event type: ${eventData.type}`);
    }
  }

  public start(port: number = 3001): void {
    this.server = this.app.listen(port, () => {
      logger.info(`🚀 OpenChat Bot Server started on port ${port}`);
      logger.info('📡 Bot endpoints:');
      logger.info(`   • POST http://localhost:${port}/execute_command`);
      logger.info(`   • POST http://localhost:${port}/notify`);
      logger.info(`   • GET  http://localhost:${port}/health`);
      logger.info('');
      logger.info('🔧 Register this bot in OpenChat with these endpoints');
    });
  }

  public stop(): void {
    if (this.server) {
      this.server.close();
      logger.info('OpenChat Bot Server stopped');
    }
  }
}

/**
 * Example usage patterns following OpenChat bot examples
 */
export class OpenChatBotExamples {
  
  /**
   * Album Command Example (following the Spotify album example)
   */
  static async albumCommand(client: any, searchTerm: string): Promise<void> {
    try {
      // Step 1: Validate arguments
      if (!searchTerm) {
        throw new Error('Album search term is required');
      }

      // Step 2: Send placeholder response
      const placeholder = await client.createTextMessage(
        false,
        `🎵 Searching for album: "${searchTerm}"...`
      );
      
      await client.sendMessage(placeholder);

      // Step 3: Perform the search (simulated)
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate API call
      
      // Step 4: Send final response
      const result = `🎵 Found album: "${searchTerm}"\n\n🎧 This is a simulated result. In a real implementation, this would search Spotify or another music service and return actual album information.`;
      
      await client.sendTextMessage(true, result);

      logger.info(`Album search completed for: ${searchTerm}`);

    } catch (error) {
      logger.error('Error in album command:', error);
      await client.sendTextMessage(
        true, 
        '❌ Sorry, I encountered an error searching for that album. Please try again.'
      );
    }
  }

  /**
   * Weather Command Example (following OpenChat patterns)
   */
  static async weatherCommand(client: any, location: string): Promise<void> {
    try {
      if (!location) {
        await client.sendTextMessage(
          true,
          '📍 Please provide a location. Usage: /weather [city name]'
        );
        return;
      }

      // Placeholder response
      const placeholder = await client.createTextMessage(
        false,
        `🌤️ Getting weather for ${location}...`
      );
      
      await client.sendMessage(placeholder);

      // Simulate weather API call
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Final response with weather info
      const weather = `🌤️ Weather in ${location}:
• Temperature: 72°F (22°C)
• Condition: Partly Cloudy
• Humidity: 65%
• Wind: 8 mph NW

🔮 This is simulated weather data. In a real implementation, this would connect to a weather API like OpenWeatherMap.`;
      
      await client.sendTextMessage(true, weather);

    } catch (error) {
      logger.error('Error in weather command:', error);
      await client.sendTextMessage(
        true,
        '❌ Sorry, I couldn\'t get the weather information right now. Please try again later.'
      );
    }
  }

  /**
   * AI Chat Example (natural conversation)
   */
  static async aiChatCommand(client: any, message: string): Promise<void> {
    try {
      // Send thinking indicator
      const placeholder = await client.createTextMessage(
        false,
        '🤔 Let me think about that...'
      );
      
      await client.sendMessage(placeholder);

      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 1200));
      
      // Generate contextual response
      const response = this.generateAIResponse(message);
      
      await client.sendTextMessage(true, response);

    } catch (error) {
      logger.error('Error in AI chat:', error);
      await client.sendTextMessage(
        true,
        '🤖 I\'m having trouble processing that right now. Could you try rephrasing?'
      );
    }
  }

  private static generateAIResponse(input: string): string {
    const lowerInput = input.toLowerCase();
    
    if (lowerInput.includes('hello') || lowerInput.includes('hi')) {
      return '👋 Hello! I\'m an AI assistant powered by ElizaOS. How can I help you today?';
    }
    
    if (lowerInput.includes('how are you')) {
      return '🤖 I\'m doing great! I\'m an AI agent running on OpenChat, powered by ElizaOS. I\'m here and ready to help with anything you need!';
    }
    
    if (lowerInput.includes('what can you do')) {
      return `🌟 I can help you with many things:
• Answer questions and provide information
• Have natural conversations
• Process commands like /weather, /album
• Help with creative tasks and problem-solving
• Learn from our interactions

What would you like to explore?`;
    }
    
    // Default response
    return `🤖 That's an interesting point about "${input}". As an AI agent on OpenChat, I'm here to help and discuss topics like this. What would you like to know more about?`;
  }
}

/**
 * Main execution (for standalone testing)
 */
if (require.main === module) {
  const bot = new OpenChatBotServer();
  
  // Start the bot server
  bot.start(parseInt(process.env.OPENCHAT_BOT_PORT || '3001'));
  
  // Graceful shutdown
  process.on('SIGINT', () => {
    logger.info('Shutting down OpenChat Bot Server...');
    bot.stop();
    process.exit(0);
  });
}

export default OpenChatBotServer;