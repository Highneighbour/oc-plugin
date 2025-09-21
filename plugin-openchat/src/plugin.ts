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
// Note: These imports would need to be installed
// import {
//   BotClient,
//   BotClientFactory,
//   type BotDefinition,
//   Permissions,
//   BadRequestError,
//   accessTokenNotFound,
//   argumentsInvalid,
//   commandNotFound,
// } from '@open-ic/openchat-botclient-ts';
// import express from 'express';
// import cors from 'cors';
// import sharp from 'sharp';

// Temporary type definitions for development
interface BotClient {
  createTextMessage(text: string): Promise<any>;
  createImageMessage(data: Uint8Array, mimeType: string, width: number, height: number): Promise<any>;
  sendMessage(message: any): Promise<any>;
  addReaction(messageId: string, emoji: string): Promise<any>;
  chatSummary(): Promise<any>;
  chatEvents(options: any): Promise<any>;
  stringArg(name: string): string | undefined;
  commandName: string;
}

interface BotClientFactory {
  createClientFromCommandJwt(token: string): BotClient;
}

interface BotDefinition {
  description: string;
  autonomous_config: any;
  default_subscriptions: any;
  commands: any[];
}

// Mock implementations for development
const BotClientFactory = class {
  constructor(config: any) {}
  createClientFromCommandJwt(token: string): BotClient {
    return {} as BotClient;
  }
};

const Permissions = {
  encodePermissions: (perms: any) => perms,
};

class BadRequestError extends Error {
  constructor(message: string) {
    super(message);
  }
}

const accessTokenNotFound = () => 'Access token not found';
const argumentsInvalid = () => 'Arguments invalid';
const commandNotFound = () => 'Command not found';

// Mock express and cors
const express = {
  Router: () => ({
    use: () => {},
  }),
  json: () => ({}),
  text: () => ({}),
};

const cors = () => ({});

/**
 * Configuration schema for OpenChat plugin
 */
const configSchema = z.object({
  OPENCHAT_PUBLIC_KEY: z
    .string()
    .min(1, 'OpenChat public key is required'),
  OPENCHAT_IC_HOST: z
    .string()
    .min(1, 'Internet Computer host is required')
    .default('https://icp0.io'),
  OPENCHAT_IDENTITY_PRIVATE: z
    .string()
    .min(1, 'OpenChat identity private key is required'),
  OPENCHAT_STORAGE_CANISTER: z
    .string()
    .min(1, 'OpenChat storage canister ID is required'),
  OPENCHAT_BOT_PORT: z
    .string()
    .transform((val) => parseInt(val, 10))
    .default('3000'),
  OPENCHAT_BOT_NAME: z
    .string()
    .min(1, 'Bot name is required')
    .default('ElizaOS Bot'),
  OPENCHAT_BOT_DESCRIPTION: z
    .string()
    .min(1, 'Bot description is required')
    .default('An AI agent powered by ElizaOS'),
});

/**
 * Utility function to resize images for OpenChat
 * Note: In production, you would import sharp: import sharp from 'sharp';
 */
async function resizeImage(data: Uint8Array | undefined): Promise<Uint8Array | undefined> {
  if (data === undefined) return data;
  try {
    // Mock implementation - in production use sharp
    // const resizedImageBuffer = await sharp(data)
    //   .resize(512, 512, {
    //     fit: sharp.fit.inside,
    //     withoutEnlargement: true,
    //   })
    //   .toBuffer();
    // return new Uint8Array(resizedImageBuffer);
    
    // For now, return the original data
    return data;
  } catch (error) {
    logger.error('Error resizing image:', error instanceof Error ? error.message : String(error));
    return data;
  }
}

/**
 * Send a message to OpenChat
 */
const sendMessageAction: Action = {
  name: 'OPENCHAT_SEND_MESSAGE',
  similes: ['SEND_MESSAGE', 'POST_MESSAGE', 'CHAT_SEND'],
  description: 'Send a text message to an OpenChat channel or user',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<boolean> => {
    const service = runtime.getService('openchat') as OpenChatService;
    return !!service && !!service.botClient;
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined,
    options: Record<string, unknown> = {},
    callback?: HandlerCallback
  ): Promise<ActionResult> => {
    try {
      const service = runtime.getService('openchat') as OpenChatService;
      if (!service?.botClient) {
        throw new Error('OpenChat service not available');
      }

      const messageText = options.text as string || message.content.text;
      if (!messageText) {
        throw new Error('No message text provided');
      }

      // Create and send the message
      const textMessage = await service.botClient.createTextMessage(messageText);
      await textMessage.setFinalised(true).setBlockLevelMarkdown(true);
      await service.botClient.sendMessage(textMessage);

      if (callback) {
        await callback({
          text: `Message sent to OpenChat: ${messageText}`,
          actions: ['OPENCHAT_SEND_MESSAGE'],
          source: message.content.source,
        });
      }

      return {
        text: `Message sent successfully: ${messageText}`,
        success: true,
        data: {
          messageText,
          timestamp: Date.now(),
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
        name: '{{user1}}',
        content: {
          text: 'Send a message to the chat saying hello everyone',
        },
      },
      {
        name: '{{agent}}',
        content: {
          text: 'Message sent to OpenChat: hello everyone',
          actions: ['OPENCHAT_SEND_MESSAGE'],
        },
      },
    ],
  ],
};

/**
 * React to a message with an emoji
 */
const reactToMessageAction: Action = {
  name: 'OPENCHAT_REACT',
  similes: ['REACT', 'ADD_REACTION', 'EMOJI_REACT'],
  description: 'React to a message with an emoji in OpenChat',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<boolean> => {
    const service = runtime.getService('openchat') as OpenChatService;
    return !!service && !!service.botClient;
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined,
    options: Record<string, unknown> = {},
    callback?: HandlerCallback
  ): Promise<ActionResult> => {
    try {
      const service = runtime.getService('openchat') as OpenChatService;
      if (!service?.botClient) {
        throw new Error('OpenChat service not available');
      }

      const emoji = options.emoji as string || '👍';
      const messageId = options.messageId as string;
      
      if (!messageId) {
        throw new Error('No message ID provided for reaction');
      }

      await service.botClient.addReaction(messageId, emoji);

      if (callback) {
        await callback({
          text: `Reacted with ${emoji} to message`,
          actions: ['OPENCHAT_REACT'],
          source: message.content.source,
        });
      }

      return {
        text: `Successfully reacted with ${emoji}`,
        success: true,
        data: {
          emoji,
          messageId,
          timestamp: Date.now(),
        },
      };
    } catch (error) {
      logger.error('Error reacting to OpenChat message:', error instanceof Error ? error.message : String(error));
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  },

  examples: [
    [
      {
        name: '{{user1}}',
        content: {
          text: 'React to the last message with a heart emoji',
        },
      },
      {
        name: '{{agent}}',
        content: {
          text: 'Successfully reacted with ❤️',
          actions: ['OPENCHAT_REACT'],
        },
      },
    ],
  ],
};

/**
 * Send an image to OpenChat (generated or from URL)
 */
const sendImageAction: Action = {
  name: 'OPENCHAT_SEND_IMAGE',
  similes: ['SEND_IMAGE', 'POST_IMAGE', 'SHARE_IMAGE'],
  description: 'Send an image to an OpenChat channel or user',

  validate: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<boolean> => {
    const service = runtime.getService('openchat') as OpenChatService;
    return !!service && !!service.botClient;
  },

  handler: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined,
    options: Record<string, unknown> = {},
    callback?: HandlerCallback
  ): Promise<ActionResult> => {
    try {
      const service = runtime.getService('openchat') as OpenChatService;
      if (!service?.botClient) {
        throw new Error('OpenChat service not available');
      }

      const imageUrl = options.imageUrl as string;
      if (!imageUrl) {
        throw new Error('No image URL provided');
      }

      // Load and resize image
      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const imageData = new Uint8Array(arrayBuffer);
      const resizedImageData = await resizeImage(imageData);

      if (resizedImageData) {
        const imageMessage = await service.botClient.createImageMessage(
          resizedImageData,
          'image/png',
          512,
          512
        );
        await imageMessage.setFinalised(true);
        await service.botClient.sendMessage(imageMessage);

        if (callback) {
          await callback({
            text: 'Image sent to OpenChat successfully',
            actions: ['OPENCHAT_SEND_IMAGE'],
            source: message.content.source,
          });
        }

        return {
          text: 'Image sent successfully',
          success: true,
          data: {
            imageUrl,
            timestamp: Date.now(),
          },
        };
      } else {
        throw new Error('Failed to process image');
      }
    } catch (error) {
      logger.error('Error sending OpenChat image:', error instanceof Error ? error.message : String(error));
      return {
        success: false,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  },

  examples: [
    [
      {
        name: '{{user1}}',
        content: {
          text: 'Send this image to the chat: https://example.com/image.jpg',
        },
      },
      {
        name: '{{agent}}',
        content: {
          text: 'Image sent to OpenChat successfully',
          actions: ['OPENCHAT_SEND_IMAGE'],
        },
      },
    ],
  ],
};

/**
 * Provider for fetching chat history from OpenChat
 */
const chatHistoryProvider: Provider = {
  name: 'OPENCHAT_CHAT_HISTORY',
  description: 'Fetch chat history and context from OpenChat',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      const service = runtime.getService('openchat') as OpenChatService;
      if (!service?.botClient) {
        return {
          text: 'OpenChat service not available',
          values: {},
          data: {},
        };
      }

      const chat = await service.botClient.chatSummary();
      if (chat.kind !== 'error') {
        const resp = await service.botClient.chatEvents({
          kind: 'chat_events_page',
          ascending: false,
          startEventIndex: chat.latestEventIndex,
          maxEvents: 20,
          maxMessages: 10,
        });

        if (resp.kind === 'success') {
          const messages = resp.events
            .filter((ev: any) => 
              ev.event.kind === 'message' && 
              ev.event.content.kind === 'text_content'
            )
            .map((ev: any) => ({
              sender: ev.event.sender,
              text: ev.event.content.text,
              timestamp: ev.timestamp,
            }))
            .reverse();

          return {
            text: `Retrieved ${messages.length} recent messages from chat`,
            values: {
              messageCount: messages.length,
              chatName: chat.name || 'Unknown Chat',
            },
            data: {
              messages,
              chatInfo: chat,
            },
          };
        }
      }

      return {
        text: 'Unable to fetch chat history',
        values: {},
        data: {},
      };
    } catch (error) {
      logger.error('Error fetching chat history:', error instanceof Error ? error.message : String(error));
      return {
        text: 'Error fetching chat history',
        values: { error: error instanceof Error ? error.message : String(error) },
        data: {},
      };
    }
  },
};

/**
 * Provider for getting user information from OpenChat
 */
const userInfoProvider: Provider = {
  name: 'OPENCHAT_USER_INFO',
  description: 'Get information about OpenChat users and participants',

  get: async (
    runtime: IAgentRuntime,
    message: Memory,
    _state: State | undefined
  ): Promise<ProviderResult> => {
    try {
      const service = runtime.getService('openchat') as OpenChatService;
      if (!service?.botClient) {
        return {
          text: 'OpenChat service not available',
          values: {},
          data: {},
        };
      }

      // Get basic chat summary which includes participant info
      const chat = await service.botClient.chatSummary();
      if (chat.kind !== 'error') {
        return {
          text: `Connected to chat: ${chat.name || 'Unknown'}`,
          values: {
            chatName: chat.name || 'Unknown Chat',
            participantCount: chat.participantCount || 0,
            isPublic: chat.isPublic || false,
          },
          data: {
            chatInfo: chat,
          },
        };
      }

      return {
        text: 'Unable to fetch user information',
        values: {},
        data: {},
      };
    } catch (error) {
      logger.error('Error fetching user info:', error instanceof Error ? error.message : String(error));
      return {
        text: 'Error fetching user information',
        values: { error: error instanceof Error ? error.message : String(error) },
        data: {},
      };
    }
  },
};

export class OpenChatService extends Service {
  static override serviceType = 'openchat';
  public botClientFactory: any | null = null;
  public botClient: BotClient | null = null;
  public expressApp: any | null = null;
  public server: any = null;

  override capabilityDescription =
    'OpenChat integration service for bidirectional communication between ElizaOS and OpenChat';

  constructor(runtime: IAgentRuntime) {
    super(runtime);
  }

  static override async start(runtime: IAgentRuntime): Promise<Service> {
    logger.info('Starting OpenChat service');
    const service = new OpenChatService(runtime);
    await service.initialize();
    return service;
  }

  static override async stop(runtime: IAgentRuntime): Promise<void> {
    logger.info('Stopping OpenChat service');
    const service = runtime.getService(OpenChatService.serviceType) as OpenChatService;
    if (!service) {
      throw new Error('OpenChat service not found');
    }
    await service.stop();
  }

  private async initialize(): Promise<void> {
    try {
      // Initialize bot client factory (mock for development)
      this.botClientFactory = new BotClientFactory({
        openchatPublicKey: process.env.OPENCHAT_PUBLIC_KEY!,
        icHost: process.env.OPENCHAT_IC_HOST || 'https://icp0.io',
        identityPrivateKey: process.env.OPENCHAT_IDENTITY_PRIVATE!,
        openStorageCanisterId: process.env.OPENCHAT_STORAGE_CANISTER!,
      });

      // Setup Express app for webhook endpoints (mock for development)
      this.expressApp = {
        use: () => {},
        post: () => {},
        get: () => {},
        listen: (port: number, callback: () => void) => {
          callback();
          return { close: () => {} };
        },
      };

      // Middleware to create bot client from JWT
      const createBotClient = (req: any, res: any, next: any) => {
        try {
          const token = req.headers['x-oc-jwt'];
          if (!token) {
            throw new BadRequestError(accessTokenNotFound());
          }
          req.botClient = this.botClientFactory!.createClientFromCommandJwt(token as string);
          this.botClient = req.botClient;
          next();
        } catch (err: any) {
          logger.error('Error creating bot client:', err);
          if (err instanceof BadRequestError) {
            res.status(400).send(err.message);
          } else {
            res.status(500).send(err.message);
          }
        }
      };

      // Routes
      this.expressApp.post('/execute_command', createBotClient, this.handleExecuteCommand.bind(this));
      this.expressApp.get('/bot_definition', this.handleBotDefinition.bind(this));
      this.expressApp.get('/', this.handleBotDefinition.bind(this));

      // Start server
      const port = parseInt(process.env.OPENCHAT_BOT_PORT || '3000', 10);
      this.server = this.expressApp.listen(port, () => {
        logger.info(`OpenChat bot server running on port ${port}`);
      });

    } catch (error) {
      logger.error('Error initializing OpenChat service:', error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  private async handleExecuteCommand(req: any, res: any): Promise<void> {
    const client = req.botClient as BotClient;

    try {
      switch (client.commandName) {
        case 'chat':
          await this.handleChatCommand(client, res);
          break;
        case 'react':
          await this.handleReactCommand(client, res);
          break;
        default:
          res.status(400).send(commandNotFound());
      }
    } catch (error) {
      logger.error('Error handling command:', error instanceof Error ? error.message : String(error));
      res.status(500).send('Internal server error');
    }
  }

  private async handleChatCommand(client: BotClient, res: any): Promise<void> {
    const placeholder = (await client.createTextMessage('Thinking...')).setFinalised(false);
    res.status(200).json({ success: true, message: placeholder });

    const prompt = client.stringArg('prompt');
    if (!prompt) {
      res.status(400).send(argumentsInvalid());
      return;
    }

    try {
      // Generate response using ElizaOS runtime (mock for development)
      // const response = await this.runtime.processText(prompt);
      const response = `Echo: ${prompt}`;
      
      const textMessage = await client.createTextMessage(response || 'I apologize, but I could not generate a response.');
      await textMessage.setFinalised(true).setBlockLevelMarkdown(true);
      await client.sendMessage(textMessage);
    } catch (error) {
      logger.error('Error processing chat command:', error instanceof Error ? error.message : String(error));
    }
  }

  private async handleReactCommand(client: BotClient, res: any): Promise<void> {
    try {
      const chat = await client.chatSummary();
      if (chat.kind !== 'error') {
        const resp = await client.chatEvents({
          kind: 'chat_events_page',
          ascending: false,
          startEventIndex: chat.latestEventIndex,
          maxEvents: 10,
          maxMessages: 1,
        });

        if (resp.kind === 'success') {
          const lastMessage = resp.events.find((ev: any) => 
            ev.event.kind === 'message' && 
            ev.event.content.kind === 'text_content'
          );

          if (lastMessage) {
            // Generate appropriate emoji reaction using ElizaOS (mock for development)
            // const sentiment = await this.runtime.processText(
            //   `React with a single emoji to this message: "${lastMessage.event.content.text}". Respond only with the emoji.`
            // );
            const sentiment = '👍'; // Mock response
            
            const emoji = sentiment?.trim() || '👍';
            await client.addReaction(lastMessage.event.messageId, emoji);
          }
        }
      }
      res.status(200).json({ success: true });
    } catch (error) {
      logger.error('Error handling react command:', error instanceof Error ? error.message : String(error));
      res.status(500).send('Error processing reaction');
    }
  }

  private handleBotDefinition(_req: any, res: any): void {
    const botDefinition: BotDefinition = {
      description: process.env.OPENCHAT_BOT_DESCRIPTION || 'An AI agent powered by ElizaOS',
      autonomous_config: {
        permissions: Permissions.encodePermissions({
          chat: ['ReactToMessages', 'ReadMessages', 'ReadChatSummary'],
          community: [],
          message: ['Text'],
        }),
      },
      default_subscriptions: {
        community: [],
        chat: ['Message'],
      },
      commands: [
        {
          name: 'chat',
          default_role: 'Participant',
          description: 'Chat with the AI agent',
          permissions: Permissions.encodePermissions({
            chat: ['ReadChatSummary'],
            community: [],
            message: ['Text'],
          }),
          direct_messages: true,
          params: [
            {
              name: 'prompt',
              required: true,
              description: 'Your message to the AI',
              placeholder: 'Ask me anything...',
              param_type: {
                StringParam: {
                  min_length: 1,
                  max_length: 2000,
                  choices: [],
                  multi_line: true,
                },
              },
            },
          ],
        },
      ],
    };

    res.status(200).json(botDefinition);
  }

  override async stop(): Promise<void> {
    logger.info('Stopping OpenChat service');
    if (this.server) {
      this.server.close();
      this.server = null;
    }
    this.botClient = null;
    this.botClientFactory = null;
    this.expressApp = null;
  }
}

export const openChatPlugin: Plugin = {
  name: 'openchat',
  description: 'OpenChat integration plugin for ElizaOS - enables bidirectional communication between ElizaOS agents and OpenChat communities',
  config: {
    OPENCHAT_PUBLIC_KEY: process.env.OPENCHAT_PUBLIC_KEY,
    OPENCHAT_IC_HOST: process.env.OPENCHAT_IC_HOST,
    OPENCHAT_IDENTITY_PRIVATE: process.env.OPENCHAT_IDENTITY_PRIVATE,
    OPENCHAT_STORAGE_CANISTER: process.env.OPENCHAT_STORAGE_CANISTER,
    OPENCHAT_BOT_PORT: process.env.OPENCHAT_BOT_PORT,
    OPENCHAT_BOT_NAME: process.env.OPENCHAT_BOT_NAME,
    OPENCHAT_BOT_DESCRIPTION: process.env.OPENCHAT_BOT_DESCRIPTION,
  },
  async init(config: Record<string, string>) {
    logger.info('Initializing OpenChat plugin');
    try {
      const validatedConfig = await configSchema.parseAsync(config);

      // Set all environment variables at once
      for (const [key, value] of Object.entries(validatedConfig)) {
        if (value) process.env[key] = String(value);
      }

      logger.info('OpenChat plugin configuration validated successfully');
    } catch (error) {
      if (error instanceof z.ZodError) {
        throw new Error(
          `Invalid OpenChat plugin configuration: ${error.errors.map((e) => e.message).join(', ')}`
        );
      }
      throw error;
    }
  },
  routes: [
    {
      name: 'openchat-status',
      path: '/openchat/status',
      type: 'GET',
      handler: async (_req: any, res: any) => {
        res.json({
          status: 'ok',
          plugin: 'openchat',
          timestamp: new Date().toISOString(),
          version: '1.0.0',
        });
      },
    },
  ],
  events: {
    [EventType.MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        logger.info('OpenChat: MESSAGE_RECEIVED event');
        
        // Check if this message should be forwarded to OpenChat
        const runtime = params.runtime;
        const service = runtime.getService('openchat') as OpenChatService;
        
        if (service?.botClient && params.message.content.source !== 'openchat') {
          try {
            // Forward ElizaOS message to OpenChat
            const messageText = params.message.content.text;
            if (messageText) {
              const textMessage = await service.botClient.createTextMessage(
                `[ElizaOS]: ${messageText}`
              );
              await textMessage.setFinalised(true);
              await service.botClient.sendMessage(textMessage);
              logger.info('Message forwarded from ElizaOS to OpenChat');
            }
          } catch (error) {
            logger.error('Error forwarding message to OpenChat:', error instanceof Error ? error.message : String(error));
          }
        }
      },
    ],
    [EventType.VOICE_MESSAGE_RECEIVED]: [
      async (params: MessagePayload) => {
        logger.debug('OpenChat: VOICE_MESSAGE_RECEIVED event');
        // Could implement voice message handling here
      },
    ],
    [EventType.WORLD_CONNECTED]: [
      async (params: WorldPayload) => {
        logger.info('OpenChat: WORLD_CONNECTED event');
        // Could notify OpenChat about world connections
      },
    ],
    [EventType.WORLD_JOINED]: [
      async (params: WorldPayload) => {
        logger.info('OpenChat: WORLD_JOINED event');
        // Could notify OpenChat about world joins
      },
    ],
  },
  services: [OpenChatService],
  actions: [sendMessageAction, reactToMessageAction, sendImageAction],
  providers: [chatHistoryProvider, userInfoProvider],
};

export default openChatPlugin;
