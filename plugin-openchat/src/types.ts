import type { Memory, UUID } from '@elizaos/core';

/**
 * OpenChat Bot Configuration
 */
export interface OpenChatConfig {
  openchatPublicKey: string;
  icHost: string;
  identityPrivateKey: string;
  openStorageCanisterId: string;
  botPort?: number;
}

/**
 * OpenChat Message Types
 */
export interface OpenChatMessage {
  id: UUID;
  content: {
    text: string;
    source?: string;
    actions?: string[];
  };
  userId: UUID;
  chatId: UUID;
  timestamp: number;
  messageType: 'text' | 'image' | 'file' | 'poll' | 'crypto';
}

/**
 * OpenChat Command Context
 */
export interface OpenChatCommandContext {
  jwt: string;
  command: string;
  args: Record<string, any>;
  userId: UUID;
  chatId: UUID;
  messageId?: UUID;
}

/**
 * Extended Memory interface with OpenChat metadata
 */
export interface OpenChatMemory extends Memory {
  content: Memory['content'] & {
    metadata?: {
      chatId?: UUID;
      command?: string;
      args?: Record<string, any>;
      platform?: string;
      [key: string]: any;
    };
  };
}

/**
 * OpenChat Bot Client Interface
 */
export interface OpenChatBotClient {
  stringArg(name: string): string | undefined;
  numberArg(name: string): number | undefined;
  booleanArg(name: string): boolean | undefined;
  command: string;
  userId: UUID;
  chatId: UUID;
  createTextMessage(finalised: boolean, text: string): Promise<OpenChatMessage>;
  sendMessage(message: OpenChatMessage): Promise<void>;
  sendTextMessage(finalised: boolean, text: string): Promise<void>;
}

/**
 * ElizaOS Memory to OpenChat Message conversion
 */
export interface MessageConversion {
  toOpenChat(memory: Memory): OpenChatMessage;
  fromOpenChat(message: OpenChatMessage): Memory;
}

/**
 * OpenChat Event Types
 */
export type OpenChatEventType = 
  | 'message_received'
  | 'command_received'
  | 'user_joined'
  | 'user_left'
  | 'bot_installed'
  | 'bot_uninstalled';

/**
 * OpenChat Event Payload
 */
export interface OpenChatEventPayload {
  type: OpenChatEventType;
  data: any;
  chatId: UUID;
  userId?: UUID;
  timestamp: number;
}

/**
 * OpenChat Bot Factory Interface
 */
export interface OpenChatBotFactory {
  createClientFromCommandJwt(jwt: string): Promise<OpenChatBotClient>;
  createClientInAutonomousContext(context: {
    scope: string;
    apiGatewayUrl: string;
    autonomousPermissions?: string;
  }): Promise<OpenChatBotClient>;
}

/**
 * OpenChat Service State
 */
export interface OpenChatServiceState {
  isConnected: boolean;
  factory?: OpenChatBotFactory;
  server?: any;
  activeConnections: Map<string, OpenChatBotClient>;
}