/**
 * Mock OpenChat Bot Client for development and testing
 * This is used when the actual @open-ic/openchat-botclient-ts package is not available
 */

import type { OpenChatBotClient, OpenChatBotFactory, OpenChatMessage } from './types';
import { logger } from '@elizaos/core';
import { randomUUID } from 'crypto';
import type { UUID } from '@elizaos/core';

export class MockOpenChatBotClient implements OpenChatBotClient {
  public command: string = '';
  public userId: UUID;
  public chatId: UUID;
  
  private args: Record<string, any> = {};

  constructor(userId: UUID, chatId: UUID, command: string = '', args: Record<string, any> = {}) {
    this.userId = userId;
    this.chatId = chatId;
    this.command = command;
    this.args = args;
  }

  stringArg(name: string): string | undefined {
    const value = this.args[name];
    return typeof value === 'string' ? value : undefined;
  }

  numberArg(name: string): number | undefined {
    const value = this.args[name];
    return typeof value === 'number' ? value : undefined;
  }

  booleanArg(name: string): boolean | undefined {
    const value = this.args[name];
    return typeof value === 'boolean' ? value : undefined;
  }

  async createTextMessage(finalised: boolean, text: string): Promise<OpenChatMessage> {
    const message: OpenChatMessage = {
      id: randomUUID() as UUID,
      content: {
        text,
        source: 'openchat',
        actions: [],
      },
      userId: this.userId,
      chatId: this.chatId,
      timestamp: Date.now(),
      messageType: 'text',
    };

    logger.debug(`Mock: Created text message - ${finalised ? 'final' : 'draft'}: ${text}`);
    return message;
  }

  async sendMessage(message: OpenChatMessage): Promise<void> {
    logger.info(`Mock: Sending message to OpenChat chat ${this.chatId}: ${message.content.text}`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  async sendTextMessage(finalised: boolean, text: string): Promise<void> {
    const message = await this.createTextMessage(finalised, text);
    await this.sendMessage(message);
  }
}

export class MockOpenChatBotFactory implements OpenChatBotFactory {
  constructor(private config: any) {
    logger.info('Mock: OpenChat Bot Factory initialized');
  }

  async createClientFromCommandJwt(jwt: string): Promise<OpenChatBotClient> {
    logger.debug('Mock: Creating client from command JWT');
    
    // Parse mock JWT data (in real implementation, this would decode the actual JWT)
    const mockPayload = {
      userId: randomUUID() as UUID,
      chatId: randomUUID() as UUID,
      command: 'mock_command',
      args: { message: 'Hello from mock client' },
    };

    return new MockOpenChatBotClient(
      mockPayload.userId,
      mockPayload.chatId,
      mockPayload.command,
      mockPayload.args
    );
  }

  async createClientInAutonomousContext(context: {
    scope: string;
    apiGatewayUrl: string;
    autonomousPermissions?: string;
  }): Promise<OpenChatBotClient> {
    logger.debug('Mock: Creating autonomous client');
    
    return new MockOpenChatBotClient(
      randomUUID() as UUID,
      context.scope as UUID,
      'autonomous',
      {}
    );
  }
}

// Export for dynamic import compatibility
export const BotClientFactory = MockOpenChatBotFactory;