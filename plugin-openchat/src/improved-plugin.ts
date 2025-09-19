/**
 * Improved OpenChat Plugin for ElizaOS
 * Based on real OpenChat bot examples from open-chat-labs/open-chat-bots
 */

import type { Plugin } from '@elizaos/core';
import {
  type Action,
  type ActionResult,
  type HandlerCallback,
  type IAgentRuntime,
  type Memory,
  type State,
  logger,
  type MessagePayload,
  type WorldPayload,
  EventType,
} from '@elizaos/core';
import { z } from 'zod';

// Import improved components
import { ImprovedOpenChatService } from './improved-service';
import { improvedOpenChatActions } from './improved-actions';
import { openChatProviders } from './providers';

/**
 * OpenChat configuration schema (following real bot patterns)
 */
const openChatConfigSchema = z.object({
  OC_PUBLIC: z
    .string()
    .min(1, 'OpenChat public key is required for JWT verification')
    .describe('OpenChat public key obtained from user profile'),
  IC_HOST: z
    .string()
    .url('IC_HOST must be a valid URL')
    .describe('Internet Computer host URL (e.g., https://ic0.app)'),
  IDENTITY_PRIVATE: z
    .string()
    .min(1, 'Bot identity private key is required')
    .describe('Bot private key generated with openssl (secp256k1)'),
  STORAGE_INDEX_CANISTER: z
    .string()
    .min(1, 'Storage index canister ID is required')
    .describe('OpenChat storage index canister ID from bot client data'),
  OPENCHAT_BOT_PORT: z
    .string()
    .optional()
    .transform((val) => val ? parseInt(val) : 3001)
    .describe('Port for OpenChat bot server (default: 3001)'),
});

/**
 * OpenChat Welcome Action (following album example pattern)
 */
const openChatWelcomeAction: Action = {
  name: 'OPENCHAT_WELCOME',
  similes: ['GREET_OPENCHAT', 'WELCOME_TO_OPENCHAT', 'OPENCHAT_INTRO'],
  description: 'Welcome users to OpenChat and demonstrate capabilities',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    const text = message.content.text || '';
    return !!(
      message.content.source === 'openchat' ||
      text.toLowerCase().includes('openchat') ||
      text.toLowerCase().includes('welcome') ||
      text.toLowerCase().includes('hello')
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
      const service = runtime.getService(ImprovedOpenChatService.serviceType);
      const openChatService = service as unknown as ImprovedOpenChatService;
      const status = openChatService?.getConnectionStatus() || { connected: false, activeConnections: 0 };

      const welcomeMessage = `🎉 Welcome to OpenChat with ElizaOS! 

I'm an AI agent powered by ElizaOS, ready to help you here on OpenChat.

🔗 **Connection Status**: ${status.connected ? '✅ Connected & Ready' : '❌ Connecting...'}
🤖 **Active Sessions**: ${status.activeConnections}

**What I can do:**
• 💬 Have natural conversations - just chat with me!
• 🤖 Process commands like /help, /status, /echo
• 🧠 Provide information and assistance
• 🌟 Learn and adapt from our conversations

**Try these commands:**
• \`/help\` - See all available commands
• \`/status\` - Check my current status
• \`/echo [your message]\` - I'll echo it back
• \`/info\` - Learn more about me

Or just start chatting naturally! Ask me questions, tell me about your day, or discuss any topic you're interested in. I'm here to help! 😊`;

      if (callback) {
        await callback({
          text: welcomeMessage,
          actions: ['OPENCHAT_WELCOME'],
          source: message.content.source,
        });
      }

      return {
        text: welcomeMessage,
        success: true,
        data: {
          platform: 'openchat',
          status,
          welcomeType: 'full_introduction',
          actions: ['OPENCHAT_WELCOME'],
        },
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Error in OpenChat welcome:', errorMessage);
      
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
          text: '🎉 Welcome to OpenChat with ElizaOS! I\'m an AI agent powered by ElizaOS...',
          actions: ['OPENCHAT_WELCOME'],
        },
      },
    ],
  ],
};

/**
 * Main OpenChat Plugin (following real bot patterns)
 */
export const improvedOpenChatPlugin: Plugin = {
  name: 'improved-openchat',
  description: 'Advanced OpenChat integration for ElizaOS - following real OpenChat bot patterns from open-chat-labs examples',
  
  config: {
    OC_PUBLIC: process.env.OC_PUBLIC,
    IC_HOST: process.env.IC_HOST,
    IDENTITY_PRIVATE: process.env.IDENTITY_PRIVATE,
    STORAGE_INDEX_CANISTER: process.env.STORAGE_INDEX_CANISTER,
    OPENCHAT_BOT_PORT: process.env.OPENCHAT_BOT_PORT,
  },

  async init(config: Record<string, string>) {
    logger.info('🚀 Initializing Improved OpenChat Plugin');
    
    try {
      const validatedConfig = await openChatConfigSchema.parseAsync(config);

      // Set environment variables
      for (const [key, value] of Object.entries(validatedConfig)) {
        if (value !== undefined) {
          process.env[key] = String(value);
        }
      }

      logger.info('✅ OpenChat plugin configuration validated');
      logger.info('🔗 Bot endpoints will be available at:');
      logger.info(`   • POST http://localhost:${validatedConfig.OPENCHAT_BOT_PORT}/execute_command`);
      logger.info(`   • POST http://localhost:${validatedConfig.OPENCHAT_BOT_PORT}/notify`);
      logger.info(`   • GET  http://localhost:${validatedConfig.OPENCHAT_BOT_PORT}/health`);

    } catch (error) {
      if (error instanceof z.ZodError) {
        const errorMessages = error.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
        throw new Error(
          `❌ Invalid OpenChat plugin configuration:\n${errorMessages.join('\n')}\n\nPlease check your .env file and ensure all required variables are set.`
        );
      }
      throw error;
    }
  },

  // Routes for health checking and debugging
  routes: [
    {
      name: 'openchat-plugin-status',
      path: '/api/plugin/openchat/status',
      type: 'GET',
      handler: async (req: any, res: any) => {
        const service = req.runtime?.getService(ImprovedOpenChatService.serviceType) as ImprovedOpenChatService;
        const status = service?.getConnectionStatus() || { connected: false, activeConnections: 0 };
        
        res.json({
          status: 'ok',
          plugin: 'improved-openchat',
          version: '1.0.0',
          openchat: {
            connected: status.connected,
            activeConnections: status.activeConnections,
            botPort: process.env.OPENCHAT_BOT_PORT || 3001,
          },
          timestamp: new Date().toISOString(),
        });
      },
    },
  ],

  // Event handlers for OpenChat integration
  events: {
    [EventType.MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        if (params.message.content.source === 'openchat') {
          logger.info(`📨 OpenChat message received in room ${params.message.roomId}`);
          logger.debug(`Message content: ${params.message.content.text}`);
        }
      },
    ],
    [EventType.VOICE_MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        if (params.message.content.source === 'openchat') {
          logger.info(`🎤 OpenChat voice message received in room ${params.message.roomId}`);
        }
      },
    ],
    [EventType.WORLD_CONNECTED]: [
      async (params: WorldPayload) => {
        logger.info('🌍 World connected - OpenChat integration active');
      },
    ],
    [EventType.WORLD_JOINED]: [
      async (params: WorldPayload) => {
        logger.info('🌍 World joined - OpenChat ready for interactions');
      },
    ],
  },

  // Core plugin components
  services: [ImprovedOpenChatService],
  actions: [openChatWelcomeAction, ...improvedOpenChatActions],
  providers: openChatProviders,

  // No dependencies required
  dependencies: [],
};

export default improvedOpenChatPlugin;