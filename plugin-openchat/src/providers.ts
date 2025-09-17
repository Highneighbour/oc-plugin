import {
  type Provider,
  type ProviderResult,
  type IAgentRuntime,
  type Memory,
  type State,
  logger,
} from '@elizaos/core';
import { OpenChatService } from './service';
import type { OpenChatMemory } from './types';

/**
 * Provider that supplies OpenChat connection and status information
 */
export const openChatStatusProvider: Provider = {
  name: 'OPENCHAT_STATUS',
  description: 'Provides current OpenChat connection status and capabilities',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      const service = runtime.getService(OpenChatService.serviceType);
      
      if (!service) {
        return {
          text: 'OpenChat service is not available',
          values: {
            connected: false,
            service_available: false,
          },
          data: {
            status: 'service_unavailable',
          },
        };
      }

      const openChatService = service as unknown as OpenChatService;
      const status = openChatService.getConnectionStatus();
      
      return {
        text: `OpenChat connection: ${status.connected ? 'Connected' : 'Disconnected'}. Active connections: ${status.activeConnections}.`,
        values: {
          connected: status.connected,
          active_connections: status.activeConnections,
          service_available: true,
        },
        data: {
          status: status.connected ? 'connected' : 'disconnected',
          activeConnections: status.activeConnections,
          platform: 'openchat',
        },
      };

    } catch (error) {
      logger.error('Error getting OpenChat status:', error instanceof Error ? error.message : String(error));
      return {
        text: 'Error retrieving OpenChat status',
        values: {
          connected: false,
          error: true,
        },
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  },
};

/**
 * Provider that supplies OpenChat context from message metadata
 */
export const openChatContextProvider: Provider = {
  name: 'OPENCHAT_CONTEXT',
  description: 'Provides OpenChat-specific context from the current conversation',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      // Check if the message is from OpenChat
      const isOpenChatMessage = message.content.source === 'openchat';
      
      if (!isOpenChatMessage) {
        return {
          text: 'Not an OpenChat conversation',
          values: {
            is_openchat: false,
          },
          data: {
            platform: 'other',
          },
        };
      }

      const openChatMemory = message as OpenChatMemory;
      const metadata = openChatMemory.content.metadata || {};
      const chatId = metadata.chatId || message.roomId;
      const command = metadata.command;
      const args = metadata.args || {};

      let contextText = `OpenChat conversation in chat: ${chatId}`;
      
      if (command) {
        contextText += `. Processing command: ${command}`;
        if (Object.keys(args).length > 0) {
          contextText += ` with arguments: ${JSON.stringify(args)}`;
        }
      }

      return {
        text: contextText,
        values: {
          is_openchat: true,
          chat_id: chatId,
          has_command: !!command,
          command: command || null,
          args_count: Object.keys(args).length,
        },
        data: {
          platform: 'openchat',
          chatId,
          command,
          args,
          metadata,
        },
      };

    } catch (error) {
      logger.error('Error getting OpenChat context:', error instanceof Error ? error.message : String(error));
      return {
        text: 'Error retrieving OpenChat context',
        values: {
          is_openchat: false,
          error: true,
        },
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  },
};

/**
 * Provider that supplies available OpenChat capabilities
 */
export const openChatCapabilitiesProvider: Provider = {
  name: 'OPENCHAT_CAPABILITIES',
  description: 'Provides information about available OpenChat bot capabilities',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      const service = runtime.getService(OpenChatService.serviceType);
      const isServiceAvailable = !!service;
      const openChatService = service as unknown as OpenChatService;
      const status = openChatService?.getConnectionStatus() || { connected: false, activeConnections: 0 };

      const capabilities = [
        'Send messages to OpenChat conversations',
        'Receive and process OpenChat commands',
        'Handle OpenChat events and notifications',
        'Provide real-time status information',
        'Support autonomous messaging',
      ];

      const availableCommands = [
        '/help - Show available commands',
        '/status - Check bot status',
        '/echo [message] - Echo back a message',
      ];

      const capabilitiesText = `OpenChat Bot Capabilities:
${capabilities.map(cap => `• ${cap}`).join('\n')}

Available Commands:
${availableCommands.map(cmd => `• ${cmd}`).join('\n')}

Service Status: ${isServiceAvailable ? (status.connected ? 'Online' : 'Offline') : 'Unavailable'}`;

      return {
        text: capabilitiesText,
        values: {
          service_available: isServiceAvailable,
          connected: status.connected,
          capabilities_count: capabilities.length,
          commands_count: availableCommands.length,
        },
        data: {
          capabilities,
          commands: availableCommands,
          status,
          platform: 'openchat',
        },
      };

    } catch (error) {
      logger.error('Error getting OpenChat capabilities:', error instanceof Error ? error.message : String(error));
      return {
        text: 'Error retrieving OpenChat capabilities',
        values: {
          error: true,
        },
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  },
};

/**
 * Provider that helps format messages for OpenChat
 */
export const openChatFormatterProvider: Provider = {
  name: 'OPENCHAT_FORMATTER',
  description: 'Provides formatting guidelines for OpenChat messages',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      const formattingGuidelines = `OpenChat Message Formatting:
• Keep messages concise and clear
• Use emojis sparingly for better readability
• Break long messages into multiple shorter ones
• Use proper markdown formatting when supported
• Consider the chat context and audience
• Respond promptly to commands and questions`;

      return {
        text: formattingGuidelines,
        values: {
          has_formatting_rules: true,
          platform: 'openchat',
        },
        data: {
          guidelines: [
            'Keep messages concise and clear',
            'Use emojis sparingly',
            'Break long messages into shorter ones',
            'Use proper markdown formatting',
            'Consider chat context',
            'Respond promptly',
          ],
          platform: 'openchat',
        },
      };

    } catch (error) {
      logger.error('Error getting OpenChat formatter info:', error instanceof Error ? error.message : String(error));
      return {
        text: 'Error retrieving formatting guidelines',
        values: {
          error: true,
        },
        data: {
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  },
};

export const openChatProviders = [
  openChatStatusProvider,
  openChatContextProvider,
  openChatCapabilitiesProvider,
  openChatFormatterProvider,
];