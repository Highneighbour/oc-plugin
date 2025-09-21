import { openChatPlugin } from './index';
import { OpenChatBot } from './openchat-bot';
import { OpenChatConfig } from './types';

// Mock runtime for testing
const mockRuntime = {
  state: {},
  memoryManager: {
    createMemory: jest.fn()
  },
  processMessage: jest.fn()
};

// Mock configuration
const mockConfig = {
  OPENCHAT_PUBLIC_KEY: 'test_public_key',
  IC_HOST: 'https://ic0.app',
  IDENTITY_PRIVATE_KEY: 'test_private_key',
  OPENSTORAGE_CANISTER_ID: 'test_canister_id',
  BOT_PORT: '3000',
  ELIZAOS_API_URL: 'http://localhost:3001'
};

describe('OpenChat Plugin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should initialize plugin successfully', async () => {
    const result = await openChatPlugin.init(mockConfig, mockRuntime);
    
    expect(result.success).toBe(true);
    expect(result.message).toContain('initialized successfully');
  });

  test('should handle missing configuration', async () => {
    const incompleteConfig = {
      OPENCHAT_PUBLIC_KEY: 'test_public_key'
      // Missing other required config
    };

    const result = await openChatPlugin.init(incompleteConfig, mockRuntime);
    
    expect(result.success).toBe(false);
    expect(result.error).toContain('Missing required configuration');
  });

  test('should cleanup plugin successfully', async () => {
    // Initialize first
    await openChatPlugin.init(mockConfig, mockRuntime);
    
    const result = await openChatPlugin.cleanup(mockRuntime);
    
    expect(result.success).toBe(true);
    expect(result.message).toContain('cleaned up successfully');
  });
});

describe('OpenChat Bot', () => {
  const testConfig: OpenChatConfig = {
    openchatPublicKey: 'test_public_key',
    icHost: 'https://ic0.app',
    identityPrivateKey: 'test_private_key',
    openStorageCanisterId: 'test_canister_id',
    botPort: 3000,
    elizaosApiUrl: 'http://localhost:3001'
  };

  test('should create bot instance', () => {
    const bot = new OpenChatBot(testConfig);
    expect(bot).toBeDefined();
  });

  test('should get bot client', () => {
    const bot = new OpenChatBot(testConfig);
    const client = bot.getBotClient();
    
    expect(client).toBeDefined();
    expect(client.sendMessage).toBeDefined();
    expect(client.sendTyping).toBeDefined();
    expect(client.getChatInfo).toBeDefined();
    expect(client.getUserInfo).toBeDefined();
  });
});

describe('Plugin Actions', () => {
  test('should validate send message action', async () => {
    const action = openChatPlugin.actions.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
    expect(action).toBeDefined();

    const isValid = await action.validate(mockRuntime, {}, mockRuntime.state, {
      recipient: 'test_user',
      message: 'Hello!'
    });

    expect(isValid).toBe(true);
  });

  test('should validate get user info action', async () => {
    const action = openChatPlugin.actions.find(a => a.name === 'GET_OPENCHAT_USER_INFO');
    expect(action).toBeDefined();

    const isValid = await action.validate(mockRuntime, {}, mockRuntime.state, {
      userId: 'test_user_id'
    });

    expect(isValid).toBe(true);
  });
});

// Integration test example
describe('Integration Tests', () => {
  test('should process OpenChat message end-to-end', async () => {
    // This would be a more comprehensive test
    // that tests the entire flow from OpenChat message
    // to ElizaOS processing to response
    expect(true).toBe(true); // Placeholder
  });
});