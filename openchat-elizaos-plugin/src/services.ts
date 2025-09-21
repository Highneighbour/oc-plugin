import { Service } from '@elizaos/core';
import { OpenChatBot } from './openchat-bot';
import { OpenChatConfig } from './types';

export const openChatBotService: Service = {
  name: 'openchat-bot-service',
  description: 'OpenChat bot service for handling OpenChat integration',
  initialize: async (runtime, config) => {
    try {
      const openChatConfig: OpenChatConfig = {
        openchatPublicKey: config.OPENCHAT_PUBLIC_KEY || '',
        icHost: config.IC_HOST || 'https://ic0.app',
        identityPrivateKey: config.IDENTITY_PRIVATE_KEY || '',
        openStorageCanisterId: config.OPENSTORAGE_CANISTER_ID || '',
        botPort: parseInt(config.BOT_PORT || '3000'),
        elizaosApiUrl: config.ELIZAOS_API_URL || 'http://localhost:3001'
      };

      // Validate required configuration
      if (!openChatConfig.openchatPublicKey || 
          !openChatConfig.identityPrivateKey || 
          !openChatConfig.openStorageCanisterId) {
        throw new Error('Missing required OpenChat configuration');
      }

      // Create and start the OpenChat bot
      const bot = new OpenChatBot(openChatConfig);
      await bot.start();

      // Store bot instance in runtime state
      runtime.state.openchatBot = bot;
      runtime.state.openchatBotClient = bot.getBotClient();

      console.log('OpenChat bot service initialized successfully');
      
      return {
        success: true,
        message: 'OpenChat bot service initialized',
        data: {
          botPort: openChatConfig.botPort,
          elizaosApiUrl: openChatConfig.elizaosApiUrl
        }
      };
    } catch (error) {
      console.error('Error initializing OpenChat bot service:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },
  cleanup: async (runtime) => {
    try {
      const bot = runtime.state.openchatBot;
      if (bot) {
        await bot.stop();
        delete runtime.state.openchatBot;
        delete runtime.state.openchatBotClient;
      }
      
      console.log('OpenChat bot service cleaned up successfully');
      return { success: true };
    } catch (error) {
      console.error('Error cleaning up OpenChat bot service:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
};

export const openChatServices: Service[] = [
  openChatBotService
];