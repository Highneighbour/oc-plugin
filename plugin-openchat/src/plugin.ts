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

// Import OpenChat components
import { OpenChatService } from './service';
import { openChatActions } from './actions';
import { openChatProviders } from './providers';

/**
 * Defines the configuration schema for OpenChat plugin
 */
const configSchema = z.object({
  OC_PUBLIC: z
    .string()
    .min(1, 'OpenChat public key is required')
    .describe('OpenChat public key for JWT verification'),
  IC_HOST: z
    .string()
    .url('IC_HOST must be a valid URL')
    .describe('Internet Computer host URL'),
  IDENTITY_PRIVATE: z
    .string()
    .min(1, 'Bot identity private key is required')
    .describe('Bot private key for authentication'),
  STORAGE_INDEX_CANISTER: z
    .string()
    .min(1, 'Storage index canister ID is required')
    .describe('OpenChat storage index canister ID'),
  OPENCHAT_BOT_PORT: z
    .string()
    .optional()
    .transform((val) => val ? parseInt(val) : 3001)
    .describe('Port for OpenChat bot server'),
});

/**
 * OpenChat Welcome Action - demonstrates OpenChat integration
 */
const openChatWelcomeAction: Action = {
  name: 'OPENCHAT_WELCOME',
  similes: ['GREET_OPENCHAT', 'WELCOME_OPENCHAT', 'OPENCHAT_HELLO'],
  description: 'Welcomes users to OpenChat and shows available capabilities',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    // Valid if message is from OpenChat or mentions OpenChat
    const text = message.content.text || '';
    return !!(
      message.content.source === 'openchat' ||
      text.toLowerCase().includes('openchat') ||
      text.toLowerCase().includes('welcome')
    );
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined,
    options: Record<string, unknown> = {},
    callback?: HandlerCallback
  ): Promise<ActionResult> => {
    try {
      const service = runtime.getService(OpenChatService.serviceType);
      const openChatService = service as unknown as OpenChatService;
      const status = openChatService?.getConnectionStatus() || { connected: false, activeConnections: 0 };

      const response = `Welcome to OpenChat! 🎉

I'm an AI agent powered by ElizaOS, ready to help you in this chat.

🔗 Connection Status: ${status.connected ? '✅ Connected' : '❌ Disconnected'}
🤖 Active Connections: ${status.activeConnections}

Available commands:
• /help - Show all available commands
• /status - Check my current status
• /echo [message] - Echo back your message

You can also just chat with me naturally - I'll understand and respond to your messages!`;

      if (callback) {
        await callback({
          text: response,
          actions: ['OPENCHAT_WELCOME'],
          source: message.content.source,
        });
      }

      return {
        text: response,
        success: true,
        data: {
          platform: 'openchat',
          status,
          actions: ['OPENCHAT_WELCOME'],
        },
      };
    } catch (error) {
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
          text: 'Welcome to OpenChat!',
          source: 'openchat',
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Welcome to OpenChat! 🎉\n\nI\'m an AI agent powered by ElizaOS...',
          actions: ['OPENCHAT_WELCOME'],
        },
      },
    ],
  ],
};

// OpenChat providers are imported from providers.ts

// OpenChat service is imported from service.ts and exported there

export const openChatPlugin: Plugin = {
  name: 'plugin-openchat',
  description: 'OpenChat integration plugin for ElizaOS - enables agents to send and receive messages through OpenChat',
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
        if (value !== undefined) {
          process.env[key] = String(value);
        }
      }

      logger.info('OpenChat plugin configuration validated and environment variables set');
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
        throw new Error(
          `Invalid OpenChat plugin configuration:\n${errorMessages.join('\n')}`
        );
      }
      throw error;
    }
  },
  // Models are handled by the main ElizaOS runtime, not by individual plugins
  routes: [
    {
      name: 'openchat-status',
      path: '/api/openchat/status',
      type: 'GET',
      handler: async (req: any, res: any) => {
        const service = req.runtime?.getService(OpenChatService.serviceType) as OpenChatService;
        const status = service?.getConnectionStatus() || { connected: false, activeConnections: 0 };
        
        res.json({
          status: 'ok',
          plugin: 'openchat',
          openchat: status,
          timestamp: new Date().toISOString(),
        });
      },
    },
  ],
  events: {
    [EventType.MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        logger.debug('OpenChat: MESSAGE_RECEIVED event received');
        
        // Check if message is from OpenChat
        if (params.message.content.source === 'openchat') {
          logger.info(`Processing OpenChat message in room ${params.message.roomId}`);
        }
      },
    ],
    [EventType.VOICE_MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        logger.debug('OpenChat: VOICE_MESSAGE_RECEIVED event received');
        
        if (params.message.content.source === 'openchat') {
          logger.info(`Processing OpenChat voice message in room ${params.message.roomId}`);
        }
      },
    ],
    [EventType.WORLD_CONNECTED]: [
      async (params: WorldPayload) => {
        logger.debug('OpenChat: WORLD_CONNECTED event received');
        logger.debug({ world: params.world }, 'World:');
      },
    ],
    [EventType.WORLD_JOINED]: [
      async (params: WorldPayload) => {
        logger.debug('OpenChat: WORLD_JOINED event received');
        logger.debug({ world: params.world }, 'World:');
      },
    ],
  },
  services: [OpenChatService],
  actions: [openChatWelcomeAction, ...openChatActions],
  providers: openChatProviders,
  // dependencies: [], // No required dependencies for OpenChat plugin
};

export default openChatPlugin;
