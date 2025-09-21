import { Route } from '@elizaos/core';
import { Request, Response } from 'express';
import { OpenChatMessage } from './types';

export const openChatWebhookRoute: Route = {
  path: '/openchat/webhook',
  method: 'POST',
  handler: async (req: Request, res: Response, runtime) => {
    try {
      const message: OpenChatMessage = req.body;
      
      // Validate message structure
      if (!message.id || !message.content || !message.senderId || !message.chatId) {
        return res.status(400).json({
          success: false,
          error: 'Invalid message structure'
        });
      }

      // Process the message with ElizaOS
      const response = await runtime.processMessage({
        id: message.id,
        userId: message.senderId,
        content: {
          text: message.content,
          action: 'CHAT',
          args: {
            platform: 'openchat',
            chatId: message.chatId,
            messageType: message.messageType
          }
        },
        createdAt: message.timestamp
      });

      res.json({
        success: true,
        message: 'Message processed successfully',
        data: response
      });
    } catch (error) {
      console.error('Error processing OpenChat webhook:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

export const openChatStatusRoute: Route = {
  path: '/openchat/status',
  method: 'GET',
  handler: async (req: Request, res: Response, runtime) => {
    try {
      const bot = runtime.state.openchatBot;
      const botClient = runtime.state.openchatBotClient;
      
      res.json({
        success: true,
        data: {
          botRunning: !!bot,
          botClientAvailable: !!botClient,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Error getting OpenChat status:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

export const openChatSendMessageRoute: Route = {
  path: '/openchat/send-message',
  method: 'POST',
  handler: async (req: Request, res: Response, runtime) => {
    try {
      const { message, chatId, userId } = req.body;
      
      if (!message || !chatId) {
        return res.status(400).json({
          success: false,
          error: 'Message and chatId are required'
        });
      }

      const botClient = runtime.state.openchatBotClient;
      if (!botClient) {
        return res.status(503).json({
          success: false,
          error: 'OpenChat bot client not available'
        });
      }

      // Send the message
      await botClient.sendMessage(message, chatId);
      
      // Store in memory
      const memory = {
        id: `openchat_sent_${Date.now()}`,
        userId: userId || 'system',
        agentId: runtime.state.agentId,
        content: `Sent message to OpenChat chat ${chatId}: ${message}`,
        createdAt: Date.now(),
        embedding: []
      };
      
      await runtime.memoryManager.createMemory(memory);

      res.json({
        success: true,
        message: 'Message sent successfully',
        data: { message, chatId }
      });
    } catch (error) {
      console.error('Error sending OpenChat message:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error'
      });
    }
  }
};

export const openChatRoutes: Route[] = [
  openChatWebhookRoute,
  openChatStatusRoute,
  openChatSendMessageRoute
];