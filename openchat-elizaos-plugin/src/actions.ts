import { Action, Memory, State } from '@elizaos/core';
import { OpenChatMessage, OpenChatResponse } from './types';

export const sendOpenChatMessageAction: Action = {
  name: 'SEND_OPENCHAT_MESSAGE',
  description: 'Send a message to an OpenChat user',
  examples: [
    {
      user: '{{user1}}',
      content: {
        text: 'Send a message to John saying hello',
        action: 'SEND_OPENCHAT_MESSAGE',
        args: {
          recipient: 'John',
          message: 'Hello! How are you?'
        }
      }
    }
  ],
  validate: async (runtime, message, state, args) => {
    return args.recipient && args.message;
  },
  handler: async (runtime, message, state, args) => {
    try {
      const { recipient, message: messageText, chatId } = args;
      
      // Get the bot client from the plugin state
      const botClient = state.openchatBotClient;
      if (!botClient) {
        throw new Error('OpenChat bot client not available');
      }

      // Send the message
      await botClient.sendMessage(messageText, chatId);
      
      // Store the sent message in memory
      const memory: Memory = {
        id: `openchat_message_${Date.now()}`,
        userId: message.userId,
        agentId: state.agentId,
        content: `Sent message to ${recipient}: ${messageText}`,
        createdAt: Date.now(),
        embedding: []
      };
      
      await runtime.memoryManager.createMemory(memory);

      return {
        success: true,
        message: `Message sent to ${recipient}`,
        data: { recipient, message: messageText }
      };
    } catch (error) {
      console.error('Error sending OpenChat message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
};

export const getOpenChatUserInfoAction: Action = {
  name: 'GET_OPENCHAT_USER_INFO',
  description: 'Get information about an OpenChat user',
  examples: [
    {
      user: '{{user1}}',
      content: {
        text: 'Get information about user John',
        action: 'GET_OPENCHAT_USER_INFO',
        args: {
          userId: 'john123'
        }
      }
    }
  ],
  validate: async (runtime, message, state, args) => {
    return args.userId;
  },
  handler: async (runtime, message, state, args) => {
    try {
      const { userId } = args;
      
      // Get the bot client from the plugin state
      const botClient = state.openchatBotClient;
      if (!botClient) {
        throw new Error('OpenChat bot client not available');
      }

      // Get user info
      const userInfo = await botClient.getUserInfo(userId);
      
      return {
        success: true,
        message: `Retrieved user info for ${userId}`,
        data: userInfo
      };
    } catch (error) {
      console.error('Error getting OpenChat user info:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
};

export const getOpenChatChatInfoAction: Action = {
  name: 'GET_OPENCHAT_CHAT_INFO',
  description: 'Get information about an OpenChat chat',
  examples: [
    {
      user: '{{user1}}',
      content: {
        text: 'Get information about the current chat',
        action: 'GET_OPENCHAT_CHAT_INFO',
        args: {
          chatId: 'chat123'
        }
      }
    }
  ],
  validate: async (runtime, message, state, args) => {
    return args.chatId;
  },
  handler: async (runtime, message, state, args) => {
    try {
      const { chatId } = args;
      
      // Get the bot client from the plugin state
      const botClient = state.openchatBotClient;
      if (!botClient) {
        throw new Error('OpenChat bot client not available');
      }

      // Get chat info
      const chatInfo = await botClient.getChatInfo(chatId);
      
      return {
        success: true,
        message: `Retrieved chat info for ${chatId}`,
        data: chatInfo
      };
    } catch (error) {
      console.error('Error getting OpenChat chat info:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
};

export const openChatActions: Action[] = [
  sendOpenChatMessageAction,
  getOpenChatUserInfoAction,
  getOpenChatChatInfoAction
];