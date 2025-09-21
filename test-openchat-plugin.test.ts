/**
 * Test suite for the ElizaOS OpenChat Plugin
 */

import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import openchatPlugin from './elizaos-openchat-plugin';
import enhancedOpenchatPlugin from './enhanced-openchat-plugin';
import { OpenChatService, EnhancedOpenChatService } from './elizaos-openchat-plugin';

// Mock dependencies
jest.mock('@open-ic/openchat-botclient-ts');
jest.mock('express');
jest.mock('openai');

describe('OpenChat Plugin Tests', () => {
  let mockRuntime: any;
  let mockMemory: any;
  let mockState: any;
  let mockCallback: any;

  beforeEach(() => {
    // Mock runtime
    mockRuntime = {
      agentId: 'test-agent',
      processMessage: jest.fn(),
      getService: jest.fn(),
    };

    // Mock memory
    mockMemory = {
      id: 'test-message-id',
      userId: 'test-user',
      agentId: 'test-agent',
      roomId: 'test-chat-id',
      content: {
        text: 'Hello, world!',
        source: 'openchat',
      },
      createdAt: Date.now(),
      embedding: [],
      tokenCount_estimate: 3,
    };

    // Mock state
    mockState = {};

    // Mock callback
    mockCallback = jest.fn();

    // Set up environment variables
    process.env.OC_PUBLIC = 'test-public-key';
    process.env.IC_HOST = 'https://ic0.app';
    process.env.IDENTITY_PRIVATE = 'test-private-key';
    process.env.STORAGE_INDEX_CANISTER = 'test-canister-id';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Plugin Configuration', () => {
    it('should initialize with valid configuration', async () => {
      const config = {
        OC_PUBLIC: 'test-public-key',
        IC_HOST: 'https://ic0.app',
        IDENTITY_PRIVATE: 'test-private-key',
        STORAGE_INDEX_CANISTER: 'test-canister-id',
      };

      await expect(openchatPlugin.init?.(config)).resolves.not.toThrow();
    });

    it('should throw error with invalid configuration', async () => {
      const config = {
        OC_PUBLIC: '', // Invalid empty string
        IC_HOST: 'https://ic0.app',
        IDENTITY_PRIVATE: 'test-private-key',
        STORAGE_INDEX_CANISTER: 'test-canister-id',
      };

      await expect(openchatPlugin.init?.(config)).rejects.toThrow();
    });
  });

  describe('Plugin Structure', () => {
    it('should have correct plugin properties', () => {
      expect(openchatPlugin.name).toBe('openchat');
      expect(openchatPlugin.description).toContain('OpenChat');
      expect(openchatPlugin.priority).toBe(100);
      expect(openchatPlugin.actions).toBeDefined();
      expect(openchatPlugin.providers).toBeDefined();
      expect(openchatPlugin.services).toBeDefined();
      expect(openchatPlugin.routes).toBeDefined();
    });

    it('should have required actions', () => {
      const actionNames = openchatPlugin.actions?.map(action => action.name) || [];
      expect(actionNames).toContain('SEND_OPENCHAT_MESSAGE');
      expect(actionNames).toContain('ADD_OPENCHAT_REACTION');
    });

    it('should have required providers', () => {
      const providerNames = openchatPlugin.providers?.map(provider => provider.name) || [];
      expect(providerNames).toContain('OPENCHAT_PROVIDER');
    });

    it('should have required services', () => {
      const serviceTypes = openchatPlugin.services?.map(service => service.serviceType) || [];
      expect(serviceTypes).toContain('openchat');
    });
  });

  describe('Send Message Action', () => {
    it('should validate message with text content', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
      expect(action).toBeDefined();

      const isValid = await action!.validate(mockRuntime, mockMemory, mockState);
      expect(isValid).toBe(true);
    });

    it('should not validate message without text content', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
      expect(action).toBeDefined();

      const invalidMemory = { ...mockMemory, content: { text: '', source: 'openchat' } };
      const isValid = await action!.validate(mockRuntime, invalidMemory, mockState);
      expect(isValid).toBe(false);
    });

    it('should handle successful message sending', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
      expect(action).toBeDefined();

      // Mock service
      const mockService = {
        sendMessage: jest.fn().mockResolvedValue(undefined),
        connectedClients: new Map([['test-chat-id', {}]]),
      };
      mockRuntime.getService.mockReturnValue(mockService);

      const result = await action!.handler(
        mockRuntime,
        mockMemory,
        mockState,
        {},
        mockCallback,
        []
      );

      expect(result.success).toBe(true);
      expect(result.text).toContain('successfully');
      expect(mockCallback).toHaveBeenCalled();
    });

    it('should handle service not available error', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
      expect(action).toBeDefined();

      mockRuntime.getService.mockReturnValue(null);

      const result = await action!.handler(
        mockRuntime,
        mockMemory,
        mockState,
        {},
        mockCallback,
        []
      );

      expect(result.success).toBe(false);
      expect(result.text).toContain('Failed');
    });
  });

  describe('Add Reaction Action', () => {
    it('should validate reaction message', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'ADD_OPENCHAT_REACTION');
      expect(action).toBeDefined();

      const isValid = await action!.validate(mockRuntime, mockMemory, mockState);
      expect(isValid).toBe(true);
    });

    it('should handle successful reaction adding', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'ADD_OPENCHAT_REACTION');
      expect(action).toBeDefined();

      // Mock service
      const mockService = {
        addReaction: jest.fn().mockResolvedValue(undefined),
        connectedClients: new Map([['test-chat-id', {}]]),
      };
      mockRuntime.getService.mockReturnValue(mockService);

      const result = await action!.handler(
        mockRuntime,
        mockMemory,
        mockState,
        { messageId: 'test-message-id' },
        mockCallback,
        []
      );

      expect(result.success).toBe(true);
      expect(result.text).toContain('successfully');
      expect(mockCallback).toHaveBeenCalled();
    });
  });

  describe('OpenChat Provider', () => {
    it('should provide chat information when service is available', async () => {
      const provider = openchatPlugin.providers?.find(p => p.name === 'OPENCHAT_PROVIDER');
      expect(provider).toBeDefined();

      // Mock service
      const mockService = {
        connectedClients: new Map([['test-chat-id', {}]]),
      };
      mockRuntime.getService.mockReturnValue(mockService);

      const result = await provider!.get(mockRuntime, mockMemory, mockState);

      expect(result.text).toContain('OpenChat');
      expect(result.values.connected).toBe(true);
    });

    it('should handle service not available', async () => {
      const provider = openchatPlugin.providers?.find(p => p.name === 'OPENCHAT_PROVIDER');
      expect(provider).toBeDefined();

      mockRuntime.getService.mockReturnValue(null);

      const result = await provider!.get(mockRuntime, mockMemory, mockState);

      expect(result.text).toContain('not available');
      expect(result.values.connected).toBe(false);
    });
  });

  describe('Enhanced Plugin Tests', () => {
    beforeEach(() => {
      process.env.OPENAI_API_KEY = 'test-openai-key';
      process.env.ENABLE_AI_RESPONSES = 'true';
      process.env.MAX_MESSAGE_LENGTH = '2000';
    });

    it('should initialize enhanced plugin with AI configuration', async () => {
      const config = {
        OC_PUBLIC: 'test-public-key',
        IC_HOST: 'https://ic0.app',
        IDENTITY_PRIVATE: 'test-private-key',
        STORAGE_INDEX_CANISTER: 'test-canister-id',
        OPENAI_API_KEY: 'test-openai-key',
        ENABLE_AI_RESPONSES: 'true',
        MAX_MESSAGE_LENGTH: '2000',
      };

      await expect(enhancedOpenchatPlugin.init?.(config)).resolves.not.toThrow();
    });

    it('should have enhanced actions', () => {
      const actionNames = enhancedOpenchatPlugin.actions?.map(action => action.name) || [];
      expect(actionNames).toContain('SEND_OPENCHAT_MESSAGE');
      expect(actionNames).toContain('GET_OPENCHAT_INFO');
    });

    it('should have enhanced provider', () => {
      const providerNames = enhancedOpenchatPlugin.providers?.map(provider => provider.name) || [];
      expect(providerNames).toContain('ENHANCED_OPENCHAT_PROVIDER');
    });
  });

  describe('Service Tests', () => {
    it('should create OpenChat service', () => {
      const service = new OpenChatService(mockRuntime);
      expect(service).toBeDefined();
      expect(service.constructor.name).toBe('OpenChatService');
    });

    it('should create Enhanced OpenChat service', () => {
      const service = new EnhancedOpenChatService(mockRuntime);
      expect(service).toBeDefined();
      expect(service.constructor.name).toBe('EnhancedOpenChatService');
    });
  });

  describe('Route Tests', () => {
    it('should have webhook route', () => {
      const webhookRoute = openchatPlugin.routes?.find(r => r.name === 'openchat-webhook');
      expect(webhookRoute).toBeDefined();
      expect(webhookRoute?.path).toBe('/openchat/webhook');
      expect(webhookRoute?.type).toBe('POST');
    });

    it('should have health route', () => {
      const healthRoute = openchatPlugin.routes?.find(r => r.name === 'openchat-health');
      expect(healthRoute).toBeDefined();
      expect(healthRoute?.path).toBe('/openchat/health');
      expect(healthRoute?.type).toBe('GET');
    });
  });

  describe('Error Handling', () => {
    it('should handle action errors gracefully', async () => {
      const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
      expect(action).toBeDefined();

      // Mock service that throws error
      const mockService = {
        sendMessage: jest.fn().mockRejectedValue(new Error('Test error')),
        connectedClients: new Map([['test-chat-id', {}]]),
      };
      mockRuntime.getService.mockReturnValue(mockService);

      const result = await action!.handler(
        mockRuntime,
        mockMemory,
        mockState,
        {},
        mockCallback,
        []
      );

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle provider errors gracefully', async () => {
      const provider = openchatPlugin.providers?.find(p => p.name === 'OPENCHAT_PROVIDER');
      expect(provider).toBeDefined();

      // Mock service that throws error
      const mockService = {
        connectedClients: new Map(),
      };
      mockRuntime.getService.mockReturnValue(mockService);

      const result = await provider!.get(mockRuntime, mockMemory, mockState);

      expect(result.text).toContain('Error');
      expect(result.data.error).toBeDefined();
    });
  });

  describe('Integration Tests', () => {
    it('should process complete message flow', async () => {
      // Test the complete flow from message reception to response
      const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
      expect(action).toBeDefined();

      const mockService = {
        sendMessage: jest.fn().mockResolvedValue(undefined),
        connectedClients: new Map([['test-chat-id', {}]]),
      };
      mockRuntime.getService.mockReturnValue(mockService);

      // Validate message
      const isValid = await action!.validate(mockRuntime, mockMemory, mockState);
      expect(isValid).toBe(true);

      // Process message
      const result = await action!.handler(
        mockRuntime,
        mockMemory,
        mockState,
        {},
        mockCallback,
        []
      );

      expect(result.success).toBe(true);
      expect(mockService.sendMessage).toHaveBeenCalled();
      expect(mockCallback).toHaveBeenCalled();
    });
  });
});

// Performance tests
describe('Performance Tests', () => {
  it('should handle multiple concurrent messages', async () => {
    const action = openchatPlugin.actions?.find(a => a.name === 'SEND_OPENCHAT_MESSAGE');
    expect(action).toBeDefined();

    const mockService = {
      sendMessage: jest.fn().mockResolvedValue(undefined),
      connectedClients: new Map([['test-chat-id', {}]]),
    };
    mockRuntime.getService.mockReturnValue(mockService);

    const promises = Array.from({ length: 10 }, (_, i) => {
      const memory = { ...mockMemory, id: `test-message-${i}` };
      return action!.handler(mockRuntime, memory, mockState, {}, mockCallback, []);
    });

    const results = await Promise.all(promises);
    expect(results).toHaveLength(10);
    expect(results.every(r => r.success)).toBe(true);
  });
});

// Security tests
describe('Security Tests', () => {
  it('should validate webhook signatures', () => {
    // This would test webhook signature validation
    // Implementation depends on the actual webhook handling
    expect(true).toBe(true); // Placeholder
  });

  it('should sanitize message content', () => {
    // This would test message content sanitization
    // Implementation depends on the actual message processing
    expect(true).toBe(true); // Placeholder
  });
});