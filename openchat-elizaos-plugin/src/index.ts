import { Plugin } from '@elizaos/core';
import { OpenChatPlugin, OpenChatConfig } from './types';
import { openChatActions } from './actions';
import { openChatServices } from './services';
import { openChatRoutes } from './routes';

export const openChatPlugin: OpenChatPlugin = {
  name: 'openchat-plugin',
  description: 'ElizaOS plugin for OpenChat integration',
  version: '1.0.0',
  actions: openChatActions,
  services: openChatServices,
  routes: openChatRoutes,
  events: {},
  config: {} as OpenChatConfig,
  
  init: async (config, runtime) => {
    try {
      console.log('Initializing OpenChat plugin...');
      
      // Validate required configuration
      const requiredConfig = [
        'OPENCHAT_PUBLIC_KEY',
        'IDENTITY_PRIVATE_KEY',
        'OPENSTORAGE_CANISTER_ID'
      ];
      
      for (const key of requiredConfig) {
        if (!config[key]) {
          throw new Error(`Missing required configuration: ${key}`);
        }
      }

      // Store configuration
      openChatPlugin.config = {
        openchatPublicKey: config.OPENCHAT_PUBLIC_KEY,
        icHost: config.IC_HOST || 'https://ic0.app',
        identityPrivateKey: config.IDENTITY_PRIVATE_KEY,
        openStorageCanisterId: config.OPENSTORAGE_CANISTER_ID,
        botPort: parseInt(config.BOT_PORT || '3000'),
        elizaosApiUrl: config.ELIZAOS_API_URL || 'http://localhost:3001'
      };

      // Initialize services
      for (const service of openChatServices) {
        if (service.initialize) {
          const result = await service.initialize(runtime, config);
          if (!result.success) {
            throw new Error(`Failed to initialize service ${service.name}: ${result.error}`);
          }
        }
      }

      console.log('OpenChat plugin initialized successfully');
      
      return {
        success: true,
        message: 'OpenChat plugin initialized successfully',
        data: {
          actions: openChatActions.length,
          services: openChatServices.length,
          routes: openChatRoutes.length
        }
      };
    } catch (error) {
      console.error('Error initializing OpenChat plugin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  },

  cleanup: async (runtime) => {
    try {
      console.log('Cleaning up OpenChat plugin...');
      
      // Cleanup services
      for (const service of openChatServices) {
        if (service.cleanup) {
          await service.cleanup(runtime);
        }
      }

      console.log('OpenChat plugin cleaned up successfully');
      
      return {
        success: true,
        message: 'OpenChat plugin cleaned up successfully'
      };
    } catch (error) {
      console.error('Error cleaning up OpenChat plugin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
};

export default openChatPlugin;
export * from './types';
export * from './actions';
export * from './services';
export * from './routes';
export * from './openchat-bot';