import { Plugin, Action, Service, Route } from '@elizaos/core';

export interface OpenChatConfig {
  openchatPublicKey: string;
  icHost: string;
  identityPrivateKey: string;
  openStorageCanisterId: string;
  botPort?: number;
  elizaosApiUrl?: string;
}

export interface OpenChatMessage {
  id: string;
  content: string;
  senderId: string;
  senderName: string;
  chatId: string;
  timestamp: number;
  messageType: 'text' | 'command';
}

export interface OpenChatCommand {
  command: string;
  args: string[];
  userId: string;
  chatId: string;
  messageId: string;
}

export interface OpenChatResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: any;
}

export interface OpenChatBotClient {
  sendMessage: (message: string, chatId?: string) => Promise<void>;
  sendTyping: (chatId: string) => Promise<void>;
  getChatInfo: (chatId: string) => Promise<any>;
  getUserInfo: (userId: string) => Promise<any>;
}

export interface OpenChatPlugin extends Plugin {
  name: 'openchat-plugin';
  config: OpenChatConfig;
  botClient?: OpenChatBotClient;
  server?: any;
}