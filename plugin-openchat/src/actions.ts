import {
  type Action,
  type ActionResult,
  type HandlerCallback,
  type IAgentRuntime,
  type Memory,
  type State,
  logger,
  UUID,
} from '@elizaos/core';
import { OpenChatService } from './service';
import type { OpenChatMemory } from './types';

/**
 * Action to send a message to OpenChat
 */
export const sendOpenChatMessageAction: Action = {
  name: 'SEND_OPENCHAT_MESSAGE',
  similes: ['SEND_MESSAGE', 'OPENCHAT_SEND', 'MESSAGE_OPENCHAT'],
  description: 'Send a message to an OpenChat conversation',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    // Check if OpenChat service is available and connected
    const service = runtime.getService(OpenChatService.serviceType);
    if (!service) {
      logger.error('OpenChat service not found');
      return false;
    }

    const openChatService = service as unknown as OpenChatService;
    const status = openChatService.getConnectionStatus();
    if (!status.connected) {
      logger.error('OpenChat service not connected');
      return false;
    }

    // Check if we have required parameters
    const text = message.content.text;
    const openChatMemory = message as OpenChatMemory;
    const chatId = openChatMemory.content.metadata?.chatId || message.roomId;

    return !!(text && chatId);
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
      if (!service) {
        throw new Error('OpenChat service not available');
      }

      const openChatService = service as unknown as OpenChatService;
      const text = message.content.text;
      const openChatMemory = message as OpenChatMemory;
      const chatId = openChatMemory.content.metadata?.chatId || message.roomId;

      if (!text || !chatId) {
        throw new Error('Missing required parameters: text and chatId');
      }

      // Send message to OpenChat
      await openChatService.sendMessage(chatId as UUID, text);

      const response = `Message sent to OpenChat chat ${chatId}`;

      if (callback) {
        await callback({
          text: response,
          actions: ['SEND_OPENCHAT_MESSAGE'],
          source: message.content.source,
        });
      }

      return {
        text: response,
        success: true,
        data: {
          chatId,
          message: text,
          platform: 'openchat',
        },
      };

    } catch (error) {
      logger.error('Error sending OpenChat message:', error instanceof Error ? error.message : String(error));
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
          text: 'Send "Hello everyone!" to the main chat',
          metadata: {
            chatId: 'main-chat-id',
          },
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Message sent to OpenChat chat main-chat-id',
          actions: ['SEND_OPENCHAT_MESSAGE'],
        },
      },
    ],
  ],
};

/**
 * Action to get OpenChat connection status
 */
export const getOpenChatStatusAction: Action = {
  name: 'GET_OPENCHAT_STATUS',
  similes: ['OPENCHAT_STATUS', 'CHECK_OPENCHAT', 'OPENCHAT_CONNECTION'],
  description: 'Get the current status of the OpenChat connection',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    return true; // Always valid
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
      
      if (!service) {
        const response = 'OpenChat service is not available';
        
        if (callback) {
          await callback({
            text: response,
            actions: ['GET_OPENCHAT_STATUS'],
            source: message.content.source,
          });
        }

        return {
          text: response,
          success: true,
          data: {
            connected: false,
            service: 'not_available',
          },
        };
      }

      const openChatService = service as unknown as OpenChatService;
      const status = openChatService.getConnectionStatus();
      const response = `OpenChat Status: ${status.connected ? 'Connected' : 'Disconnected'} | Active connections: ${status.activeConnections}`;

      if (callback) {
        await callback({
          text: response,
          actions: ['GET_OPENCHAT_STATUS'],
          source: message.content.source,
        });
      }

      return {
        text: response,
        success: true,
        data: {
          connected: status.connected,
          activeConnections: status.activeConnections,
          platform: 'openchat',
        },
      };

    } catch (error) {
      logger.error('Error getting OpenChat status:', error instanceof Error ? error.message : String(error));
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
          text: 'What is the OpenChat connection status?',
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'OpenChat Status: Connected | Active connections: 3',
          actions: ['GET_OPENCHAT_STATUS'],
        },
      },
    ],
  ],
};

/**
 * Action to handle incoming OpenChat commands
 */
export const handleOpenChatCommandAction: Action = {
  name: 'HANDLE_OPENCHAT_COMMAND',
  similes: ['OPENCHAT_COMMAND', 'PROCESS_OPENCHAT_COMMAND'],
  description: 'Process an incoming command from OpenChat',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    // Validate that this is an OpenChat command
    const openChatMemory = message as OpenChatMemory;
    return !!(
      message.content.source === 'openchat' &&
      openChatMemory.content.metadata?.command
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
      const openChatMemory = message as OpenChatMemory;
      const command = openChatMemory.content.metadata?.command;
      const args = openChatMemory.content.metadata?.args || {};
      const chatId = openChatMemory.content.metadata?.chatId;

      logger.info(`Processing OpenChat command: ${command}`);

      // Process the command based on its type
      let response = '';
      
      switch (command) {
        case 'help':
          response = generateHelpResponse();
          break;
        case 'status':
          const service = runtime.getService(OpenChatService.serviceType);
          const openChatService = service as unknown as OpenChatService;
          const status = openChatService?.getConnectionStatus() || { connected: false, activeConnections: 0 };
          response = `Bot Status: ${status.connected ? 'Online' : 'Offline'} | Active connections: ${status.activeConnections}`;
          break;
        case 'echo':
          response = args.message || 'No message provided';
          break;
        default:
          // For unknown commands, let ElizaOS process them naturally
          response = `Processing command: ${command}`;
          break;
      }

      if (callback) {
        await callback({
          text: response,
          actions: ['HANDLE_OPENCHAT_COMMAND'],
          source: message.content.source,
        });
      }

      return {
        text: response,
        success: true,
        data: {
          command,
          args,
          chatId,
          platform: 'openchat',
        },
      };

    } catch (error) {
      logger.error('Error handling OpenChat command:', error instanceof Error ? error.message : String(error));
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
          text: '/help',
          source: 'openchat',
          metadata: {
            command: 'help',
            chatId: 'test-chat',
          },
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Available commands: /help, /status, /echo [message]',
          actions: ['HANDLE_OPENCHAT_COMMAND'],
        },
      },
    ],
  ],
};

// Helper function for generating help response
function generateHelpResponse(): string {
  return `Available OpenChat commands:
• /help - Show this help message
• /status - Check bot status
• /echo [message] - Echo back your message
• Ask me anything - I'll respond using my AI capabilities!`;
}

export const openChatActions = [
  sendOpenChatMessageAction,
  getOpenChatStatusAction,
  handleOpenChatCommandAction,
];