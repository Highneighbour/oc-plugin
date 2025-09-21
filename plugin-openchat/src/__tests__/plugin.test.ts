import { describe, expect, it, spyOn, beforeEach, afterEach, beforeAll, afterAll } from 'bun:test';
import { openChatPlugin, OpenChatService } from '../index';
import {
  type IAgentRuntime,
  type Memory,
  type State,
  type Content,
  type HandlerCallback,
  ModelType,
  logger,
  EventType,
  Action,
} from '@elizaos/core';
import dotenv from 'dotenv';
import {
  createMockRuntime,
  createTestMemory,
  createTestState,
  createUUID,
  testFixtures,
} from './test-utils';

// Define proper interfaces for test mocking
interface MockLoggerMethod {
  calls?: any[];
}

interface MockLogger {
  info: MockLoggerMethod;
  error: MockLoggerMethod;
  debug: MockLoggerMethod;
  warn: MockLoggerMethod;
}

interface PluginConfig {
  OC_PUBLIC?: string;
  IC_HOST?: string;
  IDENTITY_PRIVATE?: string;
  STORAGE_INDEX_CANISTER?: string;
  OPENCHAT_BOT_PORT?: string;
}

interface TestCallbackContent {
  text?: string;
  actions?: string[];
  source?: string;
}

interface TestActionResult {
  text?: string;
  success: boolean;
  data?: {
    actions?: string[];
    source?: string;
    chatId?: string;
    messageText?: string;
  };
  error?: Error;
}

// Setup environment variables
dotenv.config();

// Need to spy on logger
beforeAll(() => {
  spyOn(logger, 'info');
  spyOn(logger, 'error');
  spyOn(logger, 'warn');
  spyOn(logger, 'debug');
});

afterAll(() => {
  // No global restore needed in bun:test
});

describe('OpenChat Plugin Configuration', () => {
  it('should have correct plugin metadata', () => {
    expect(openChatPlugin.name).toBe('plugin-openchat');
    expect(openChatPlugin.description).toBeDefined();
    expect(openChatPlugin.description).toContain('OpenChat');
    expect(openChatPlugin.actions).toBeDefined();
    expect(openChatPlugin.actions?.length).toBeGreaterThan(0);
    expect(openChatPlugin.providers).toBeDefined();
    expect(openChatPlugin.providers?.length).toBeGreaterThan(0);
    expect(openChatPlugin.services).toBeDefined();
    expect(openChatPlugin.services?.length).toBeGreaterThan(0);
    expect(openChatPlugin.models).toBeDefined();
    expect(openChatPlugin.models?.[ModelType.TEXT_SMALL]).toBeDefined();
    expect(openChatPlugin.models?.[ModelType.TEXT_LARGE]).toBeDefined();
    expect(openChatPlugin.routes).toBeDefined();
    expect(openChatPlugin.routes?.length).toBeGreaterThan(0);
    expect(openChatPlugin.events).toBeDefined();
  });

  it('should initialize with valid configuration', async () => {
    const runtime = createMockRuntime();
    const config = { 
      OC_PUBLIC: 'test-public-key',
      IC_HOST: 'https://ic0.app',
      IDENTITY_PRIVATE: 'test-private-key',
      STORAGE_INDEX_CANISTER: 'test-canister-id'
    };

    if (openChatPlugin.init) {
      await openChatPlugin.init(config, runtime);
      expect(process.env.OC_PUBLIC).toBe('test-public-key');
      expect(process.env.IC_HOST).toBe('https://ic0.app');
      expect(process.env.IDENTITY_PRIVATE).toBe('test-private-key');
      expect(process.env.STORAGE_INDEX_CANISTER).toBe('test-canister-id');
    }
  });

  it('should handle initialization without config', async () => {
    const runtime = createMockRuntime();

    if (openChatPlugin.init) {
      // Init should not throw even with empty config
      await openChatPlugin.init({}, runtime);
    }
  });

  it('should throw error for invalid configuration', async () => {
    const runtime = createMockRuntime();
    const invalidConfig = { OC_PUBLIC: 123 }; // Should be string

    if (openChatPlugin.init) {
      await expect(openChatPlugin.init(invalidConfig as PluginConfig, runtime)).rejects.toThrow(
        'Invalid plugin configuration'
      );
    }
  });
});

describe('OpenChat Message Action', () => {
  let runtime: IAgentRuntime;
  let sendMessageAction: Action;

  beforeEach(() => {
    runtime = createMockRuntime();
    sendMessageAction = openChatPlugin?.actions?.[0] as Action;
    // Clear all spies before each test
    const mockLogger = logger as unknown as MockLogger;
    mockLogger.info.calls = [];
    mockLogger.error.calls = [];
    mockLogger.debug.calls = [];
    mockLogger.warn.calls = [];
  });

  it('should have send message action', () => {
    expect(sendMessageAction).toBeDefined();
    expect(sendMessageAction?.name).toBe('SEND_OPENCHAT_MESSAGE');
  });

  it('should validate OpenChat messages', async () => {
    if (!sendMessageAction?.validate) {
      throw new Error('Send message action validate not found');
    }

    const openChatMessage = createTestMemory({
      content: { text: 'Hello from OpenChat', source: 'openchat' },
    });

    const isValid = await sendMessageAction.validate(runtime, openChatMessage);
    expect(isValid).toBe(true);
  });

  it('should reject non-OpenChat messages', async () => {
    if (!sendMessageAction?.validate) {
      throw new Error('Send message action validate not found');
    }

    const nonOpenChatMessage = createTestMemory({
      content: { text: 'Hello from other platform', source: 'telegram' },
    });

    const isValid = await sendMessageAction.validate(runtime, nonOpenChatMessage);
    expect(isValid).toBe(false);
  });

  it('should handle send message action with callback', async () => {
    if (!sendMessageAction?.handler) {
      throw new Error('Send message action handler not found');
    }

    const message = createTestMemory({
      content: { text: 'Hello from OpenChat', source: 'openchat' },
    });

    // Mock the OpenChat service
    const mockOpenChatService = {
      sendMessage: async (chatId: string, text: string) => {
        // Mock implementation
      }
    };
    
    const mockRuntime = createMockRuntime({
      getService: (serviceType: string) => {
        if (serviceType === 'openchat') {
          return mockOpenChatService;
        }
        return null;
      }
    });

    let callbackContent: TestCallbackContent | null = null;
    const callback: HandlerCallback = async (content: Content) => {
      callbackContent = content as TestCallbackContent;
      return [];
    };

    const result = await sendMessageAction.handler(
      mockRuntime, 
      message, 
      undefined, 
      { chatId: 'test-chat-id' }, 
      callback
    );

    expect(result).toHaveProperty('success', true);
    expect(result).toHaveProperty('text');
    const typedResult = result as TestActionResult;
    expect(typedResult.data).toHaveProperty('chatId', 'test-chat-id');
    expect(typedResult.data).toHaveProperty('messageText', 'Hello from OpenChat');

    expect(callbackContent).toEqual({
      text: 'Sent message to OpenChat: Hello from OpenChat',
      actions: ['SEND_OPENCHAT_MESSAGE'],
      source: 'openchat',
    });
  });

  it('should handle missing chat ID', async () => {
    if (!sendMessageAction?.handler) {
      throw new Error('Send message action handler not found');
    }

    const message = createTestMemory({
      content: { text: 'Hello from OpenChat', source: 'openchat' },
    });

    const mockOpenChatService = {
      sendMessage: async (chatId: string, text: string) => {
        // Mock implementation
      }
    };
    
    const mockRuntime = createMockRuntime({
      getService: (serviceType: string) => {
        if (serviceType === 'openchat') {
          return mockOpenChatService;
        }
        return null;
      }
    });

    const result = await sendMessageAction.handler(
      mockRuntime, 
      message, 
      undefined, 
      {}, // No chatId provided
      undefined
    );

    expect(result).toHaveProperty('success', false);
    expect(result).toHaveProperty('error');
    const typedResult = result as TestActionResult;
    expect(typedResult.error?.message).toBe('Chat ID is required for OpenChat messages');
  });

  it('should handle missing OpenChat service', async () => {
    if (!sendMessageAction?.handler) {
      throw new Error('Send message action handler not found');
    }

    const message = createTestMemory({
      content: { text: 'Hello from OpenChat', source: 'openchat' },
    });

    const mockRuntime = createMockRuntime({
      getService: (serviceType: string) => {
        return null; // No OpenChat service
      }
    });

    const result = await sendMessageAction.handler(
      mockRuntime, 
      message, 
      undefined, 
      { chatId: 'test-chat-id' }, 
      undefined
    );

    expect(result).toHaveProperty('success', false);
    expect(result).toHaveProperty('error');
    const typedResult = result as TestActionResult;
    expect(typedResult.error?.message).toBe('OpenChat service not available');
  });
});

describe('OpenChat Provider', () => {
  const provider = openChatPlugin.providers?.[0];
  let runtime: IAgentRuntime;

  beforeEach(() => {
    runtime = createMockRuntime();
  });

  it('should have OpenChat provider', () => {
    expect(provider).toBeDefined();
    expect(provider?.name).toBe('OPENCHAT_PROVIDER');
  });

  it('should provide OpenChat data when service is available', async () => {
    if (!provider?.get) {
      throw new Error('OpenChat provider not found');
    }

    const mockOpenChatService = {
      getChatInfo: async (userId: string) => {
        return {
          userId,
          platform: 'openchat',
          connected: true,
        };
      }
    };
    
    const mockRuntime = createMockRuntime({
      getService: (serviceType: string) => {
        if (serviceType === 'openchat') {
          return mockOpenChatService;
        }
        return null;
      }
    });

    const message = createTestMemory({ userId: 'test-user' });
    const state = createTestState();

    const result = await provider.get(mockRuntime, message, state);

    expect(result).toHaveProperty('text');
    expect(result.text).toContain('OpenChat chat context');
    expect(result).toHaveProperty('values');
    expect(result.values).toHaveProperty('openchat', true);
    expect(result).toHaveProperty('data');
    expect(result.data).toHaveProperty('provider', 'OPENCHAT_PROVIDER');
  });

  it('should handle missing OpenChat service', async () => {
    if (!provider?.get) {
      throw new Error('OpenChat provider not found');
    }

    const mockRuntime = createMockRuntime({
      getService: (serviceType: string) => {
        return null; // No OpenChat service
      }
    });

    const message = createTestMemory();
    const state = createTestState();

    const result = await provider.get(mockRuntime, message, state);

    expect(result).toHaveProperty('text', 'OpenChat service not available');
    expect(result).toHaveProperty('values');
    expect(result).toHaveProperty('data');
  });
});

describe('Model Handlers', () => {
  let runtime: IAgentRuntime;

  beforeEach(() => {
    runtime = createMockRuntime();
  });

  it('should handle TEXT_SMALL model', async () => {
    const handler = openChatPlugin.models?.[ModelType.TEXT_SMALL];
    if (!handler) {
      throw new Error('TEXT_SMALL model handler not found');
    }

    const result = await handler(runtime, { prompt: 'Test prompt' });

    expect(result).toContain('ElizaOS');
    expect(result).toContain('OpenChat');
  });

  it('should handle TEXT_LARGE model', async () => {
    const handler = openChatPlugin.models?.[ModelType.TEXT_LARGE];
    if (!handler) {
      throw new Error('TEXT_LARGE model handler not found');
    }

    const result = await handler(runtime, {
      prompt: 'Test prompt with custom settings',
      maxTokens: 1000,
      temperature: 0.5,
      frequencyPenalty: 0.5,
      presencePenalty: 0.5,
    });

    expect(result).toContain('ElizaOS');
    expect(result).toContain('OpenChat');
  });
});

describe('API Routes', () => {
  let runtime: IAgentRuntime;

  beforeEach(() => {
    runtime = createMockRuntime();
  });

  it('should handle status route', async () => {
    const statusRoute = openChatPlugin.routes?.[0];
    if (!statusRoute?.handler) {
      throw new Error('Status route handler not found');
    }

    const mockRes = {
      json: (data: any) => {
        mockRes._jsonData = data;
      },
      _jsonData: null as any,
    };

    await statusRoute.handler({}, mockRes, runtime);

    expect(mockRes._jsonData).toBeDefined();
    expect(mockRes._jsonData.status).toBe('ok');
    expect(mockRes._jsonData.plugin).toBe('openchat');
    expect(mockRes._jsonData.features).toContain('message_sending');
    expect(mockRes._jsonData.timestamp).toBeDefined();
  });

  it('should handle health route', async () => {
    const healthRoute = openChatPlugin.routes?.[1];
    if (!healthRoute?.handler) {
      throw new Error('Health route handler not found');
    }

    const mockRes = {
      json: (data: any) => {
        mockRes._jsonData = data;
      },
      _jsonData: null as any,
    };

    await healthRoute.handler({}, mockRes, runtime);

    expect(mockRes._jsonData).toBeDefined();
    expect(mockRes._jsonData.status).toBe('healthy');
    expect(mockRes._jsonData.service).toBe('openchat');
    expect(mockRes._jsonData.uptime).toBeDefined();
  });
});

describe('Event Handlers', () => {
  beforeEach(() => {
    // Clear logger spy calls
    (logger.debug as any).calls = [];
    (logger.info as any).calls = [];
    (logger.error as any).calls = [];
  });

  it('should log when MESSAGE_RECEIVED event is triggered', async () => {
    const handler = openChatPlugin.events?.[EventType.MESSAGE_RECEIVED]?.[0];
    if (!handler) {
      throw new Error('MESSAGE_RECEIVED event handler not found');
    }

    const payload = testFixtures.messagePayload({
      content: { text: 'Hello', source: 'openchat' }
    });
    await handler(payload);

    expect(logger.debug).toHaveBeenCalled();
    expect(logger.info).toHaveBeenCalled();
  });

  it('should handle non-OpenChat messages', async () => {
    const handler = openChatPlugin.events?.[EventType.MESSAGE_RECEIVED]?.[0];
    if (!handler) {
      throw new Error('MESSAGE_RECEIVED event handler not found');
    }

    const payload = testFixtures.messagePayload({
      content: { text: 'Hello', source: 'telegram' }
    });
    await handler(payload);

    expect(logger.debug).toHaveBeenCalled();
    // Should not log as OpenChat message
  });
});

describe('OpenChatService', () => {
  let runtime: IAgentRuntime;

  beforeEach(() => {
    runtime = createMockRuntime();
    // Clear logger spy calls
    (logger.info as any).calls = [];
    (logger.error as any).calls = [];
  });

  it('should have correct service type', () => {
    expect(OpenChatService.serviceType).toBe('openchat');
  });

  it('should provide capability description', () => {
    const service = new OpenChatService(runtime);
    expect(service.capabilityDescription).toContain('OpenChat');
  });

  it('should handle sendMessage method', async () => {
    const service = new OpenChatService(runtime);
    
    // This should not throw
    await service.sendMessage('test-chat-id', 'Hello from OpenChat');
    
    expect(logger.info).toHaveBeenCalled();
  });

  it('should handle getChatInfo method', async () => {
    const service = new OpenChatService(runtime);
    
    const chatInfo = await service.getChatInfo('test-user');
    
    expect(chatInfo).toBeDefined();
    expect(chatInfo.userId).toBe('test-user');
    expect(chatInfo.platform).toBe('openchat');
    expect(chatInfo.connected).toBe(true);
  });
});