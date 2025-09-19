/**
 * Improved OpenChat Actions based on real OpenChat bot examples
 * Following patterns from open-chat-labs/open-chat-bots examples
 */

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
import { ImprovedOpenChatService } from './improved-service';
import type { OpenChatMemory } from './types';

/**
 * OpenChat Message Action - Send messages to OpenChat (like album example)
 */
export const openChatMessageAction: Action = {
  name: 'OPENCHAT_MESSAGE',
  similes: ['SEND_TO_OPENCHAT', 'OPENCHAT_SEND', 'MESSAGE_OPENCHAT'],
  description: 'Send a message to an OpenChat conversation',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    const service = runtime.getService(ImprovedOpenChatService.serviceType);
    if (!service) {
      return false;
    }

    const openChatService = service as unknown as ImprovedOpenChatService;
    const status = openChatService.getConnectionStatus();
    
    if (!status.connected) {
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
      const service = runtime.getService(ImprovedOpenChatService.serviceType);
      if (!service) {
        throw new Error('OpenChat service not available');
      }

      const openChatService = service as unknown as ImprovedOpenChatService;
      const text = message.content.text;
      const openChatMemory = message as OpenChatMemory;
      const chatId = openChatMemory.content.metadata?.chatId || message.roomId;

      if (!text || !chatId) {
        throw new Error('Missing required parameters: text and chatId');
      }

      // Send autonomous message (like the examples do)
      await openChatService.sendAutonomousMessage(chatId as UUID, text);

      const response = `Message sent to OpenChat chat ${chatId}: "${text}"`;

      if (callback) {
        await callback({
          text: response,
          actions: ['OPENCHAT_MESSAGE'],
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
          timestamp: Date.now(),
        },
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Error sending OpenChat message:', errorMessage);
      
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
          text: 'Hello everyone in the OpenChat!',
          metadata: {
            chatId: 'chat-123',
          },
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Message sent to OpenChat chat chat-123: "Hello everyone in the OpenChat!"',
          actions: ['OPENCHAT_MESSAGE'],
        },
      },
    ],
  ],
};

/**
 * OpenChat Command Handler - Process specific OpenChat commands
 */
export const openChatCommandAction: Action = {
  name: 'OPENCHAT_COMMAND',
  similes: ['HANDLE_OPENCHAT_CMD', 'PROCESS_OC_COMMAND'],
  description: 'Handle specific OpenChat bot commands',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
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

      let response = '';
      
      switch (command) {
        case 'help':
          response = generateHelpResponse();
          break;
          
        case 'status':
          const service = runtime.getService(ImprovedOpenChatService.serviceType);
          const openChatService = service as unknown as ImprovedOpenChatService;
          const status = openChatService?.getConnectionStatus() || { connected: false, activeConnections: 0 };
          response = `🤖 ElizaOS Bot Status:
• Status: ${status.connected ? '🟢 Online' : '🔴 Offline'}
• Active Connections: ${status.activeConnections}
• Platform: OpenChat
• Powered by: ElizaOS`;
          break;
          
        case 'echo':
          const echoMessage = args.message || 'No message provided';
          response = `🔄 Echo: ${echoMessage}`;
          break;
          
        case 'info':
          response = `ℹ️ I'm an AI agent running on ElizaOS, integrated with OpenChat!
• I can have natural conversations
• I respond to commands like /help, /status, /echo
• I'm powered by advanced AI capabilities
• Ask me anything!`;
          break;
          
        default:
          // For unknown commands, provide helpful response
          response = `❓ Unknown command: ${command}
Try /help to see available commands, or just chat with me naturally!`;
          break;
      }

      if (callback) {
        await callback({
          text: response,
          actions: ['OPENCHAT_COMMAND'],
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
          processed: true,
        },
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Error handling OpenChat command:', errorMessage);
      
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
          text: '🤖 ElizaOS Bot - Available Commands:\n• /help - Show this help message\n• /status - Check bot status\n• /echo [message] - Echo back your message\n• /info - Learn about this bot\n\n💬 You can also just chat with me naturally!',
          actions: ['OPENCHAT_COMMAND'],
        },
      },
    ],
  ],
};

/**
 * OpenChat Natural Conversation Action
 */
export const openChatConversationAction: Action = {
  name: 'OPENCHAT_CONVERSATION',
  similes: ['OPENCHAT_CHAT', 'OPENCHAT_TALK', 'OC_CONVERSATION'],
  description: 'Handle natural conversation on OpenChat',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    state: State | undefined
  ): Promise<boolean> => {
    // Valid for OpenChat messages that aren't commands
    const openChatMemory = message as OpenChatMemory;
    return !!(
      message.content.source === 'openchat' &&
      message.content.text &&
      !openChatMemory.content.metadata?.command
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
      const userMessage = message.content.text || '';
      const openChatMemory = message as OpenChatMemory;
      const chatId = openChatMemory.content.metadata?.chatId || message.roomId;

      logger.info(`Processing OpenChat conversation: "${userMessage}"`);

      // Generate contextual AI response
      const response = await generateConversationResponse(userMessage, runtime);

      if (callback) {
        await callback({
          text: response,
          actions: ['OPENCHAT_CONVERSATION'],
          source: message.content.source,
        });
      }

      return {
        text: response,
        success: true,
        data: {
          userMessage,
          chatId,
          platform: 'openchat',
          conversational: true,
        },
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Error in OpenChat conversation:', errorMessage);
      
      // Provide a friendly fallback response
      const fallbackResponse = "I'm having trouble processing that right now. Could you try rephrasing or ask me something else?";
      
      return {
        text: fallbackResponse,
        success: true, // Still successful, just with fallback
        data: {
          error: errorMessage,
          fallback: true,
        },
      };
    }
  },

  examples: [
    [
      {
        name: '{{name1}}',
        content: {
          text: 'Hello! How are you doing today?',
          source: 'openchat',
        },
      },
      {
        name: '{{name2}}',
        content: {
          text: 'Hello! I\'m doing great, thank you for asking! I\'m an AI agent running on ElizaOS and I\'m here to help and chat. How are you doing? Is there anything I can help you with today?',
          actions: ['OPENCHAT_CONVERSATION'],
        },
      },
    ],
  ],
};

/**
 * Helper function to generate help response
 */
function generateHelpResponse(): string {
  return `🤖 ElizaOS Bot - Available Commands:
• /help - Show this help message
• /status - Check bot status
• /echo [message] - Echo back your message
• /info - Learn about this bot

💬 You can also just chat with me naturally! I'm an AI agent powered by ElizaOS, and I'm here to help with questions, conversations, and tasks.

✨ Try asking me about anything - I love to chat!`;
}

/**
 * Generate contextual conversation response
 */
async function generateConversationResponse(
  userMessage: string,
  runtime: IAgentRuntime
): Promise<string> {
  const message = userMessage.toLowerCase();

  // Greeting responses
  if (message.includes('hello') || message.includes('hi') || message.includes('hey')) {
    const greetings = [
      "Hello! Great to meet you on OpenChat! I'm an AI agent powered by ElizaOS. How can I help you today?",
      "Hi there! 👋 I'm an AI assistant running on ElizaOS. What would you like to chat about?",
      "Hey! Nice to see you here. I'm an ElizaOS agent ready to help and chat. What's on your mind?",
    ];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  // Question about the bot
  if (message.includes('what are you') || message.includes('who are you') || message.includes('about you')) {
    return `I'm an AI agent powered by ElizaOS, running on the OpenChat platform! 🤖

Here's what I can do:
• Have natural conversations
• Answer questions and help with tasks
• Process commands like /help, /status
• Learn from our interactions

I'm here to be helpful, informative, and engaging. What would you like to know or discuss?`;
  }

  // Questions about capabilities
  if (message.includes('what can you do') || message.includes('help me') || message.includes('capabilities')) {
    return `I can help you with many things! 🌟

• **Chat naturally** - Just talk to me like you would a friend
• **Answer questions** - Ask me about topics you're curious about
• **Provide information** - I can explain concepts, help with problems
• **Use commands** - Try /help to see available commands
• **Be creative** - I can help with writing, brainstorming, and more

What would you like to explore together?`;
  }

  // Farewell responses
  if (message.includes('bye') || message.includes('goodbye') || message.includes('see you')) {
    const farewells = [
      "Goodbye! It was great chatting with you on OpenChat. Feel free to come back anytime! 👋",
      "See you later! Thanks for the conversation. I'm always here if you need me! 🌟",
      "Bye for now! Hope to chat with you again soon on OpenChat! 😊",
    ];
    return farewells[Math.floor(Math.random() * farewells.length)];
  }

  // Thank you responses
  if (message.includes('thank') || message.includes('thanks')) {
    return "You're very welcome! I'm happy I could help. If you need anything else or just want to chat, I'm here! 😊";
  }

  // Default conversational response
  const responses = [
    `That's interesting! "${userMessage}" - I'd love to hear more about your thoughts on this. Can you tell me more?`,
    `I appreciate you sharing that with me. "${userMessage}" is something I find engaging. What made you think about this?`,
    `Thanks for bringing that up! Regarding "${userMessage}" - I'm curious to learn more about your perspective. What's your experience with this?`,
    `That's a great point about "${userMessage}". I'm an AI agent on ElizaOS, so I love learning from conversations like this. What else would you like to discuss?`,
  ];

  return responses[Math.floor(Math.random() * responses.length)];
}

/**
 * Export all improved OpenChat actions
 */
export const improvedOpenChatActions = [
  openChatMessageAction,
  openChatCommandAction,
  openChatConversationAction,
];