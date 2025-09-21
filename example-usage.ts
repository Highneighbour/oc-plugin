/**
 * Example usage of the ElizaOS OpenChat Plugin
 * This file demonstrates how to integrate the plugin with an ElizaOS agent
 */

import { Agent } from '@elizaos/core';
import openchatPlugin from './elizaos-openchat-plugin';
import enhancedOpenchatPlugin from './enhanced-openchat-plugin';

// Example 1: Basic OpenChat Plugin Integration
export function createBasicOpenChatAgent() {
  const agent = new Agent({
    name: 'OpenChatBot',
    description: 'A bot that interacts with OpenChat through ElizaOS',
    model: 'gpt-4o-mini', // or your preferred model
    plugins: [openchatPlugin],
    // ... other agent configuration
  });

  return agent;
}

// Example 2: Enhanced OpenChat Plugin with AI Integration
export function createEnhancedOpenChatAgent() {
  const agent = new Agent({
    name: 'EnhancedOpenChatBot',
    description: 'An enhanced bot with AI integration for OpenChat',
    model: 'gpt-4o-mini',
    plugins: [enhancedOpenchatPlugin],
    // ... other agent configuration
  });

  return agent;
}

// Example 3: Custom Agent with Multiple Plugins
export function createMultiPluginAgent() {
  const agent = new Agent({
    name: 'MultiPluginBot',
    description: 'A bot with multiple integrations including OpenChat',
    model: 'gpt-4o-mini',
    plugins: [
      openchatPlugin,
      // Add other plugins here
      // telegramPlugin,
      // discordPlugin,
    ],
    // ... other agent configuration
  });

  return agent;
}

// Example 4: Environment Configuration
export const environmentConfig = {
  // OpenChat Configuration
  OC_PUBLIC: process.env.OC_PUBLIC || 'your_openchat_public_key',
  IC_HOST: process.env.IC_HOST || 'https://ic0.app',
  IDENTITY_PRIVATE: process.env.IDENTITY_PRIVATE || 'your_identity_private_key',
  STORAGE_INDEX_CANISTER: process.env.STORAGE_INDEX_CANISTER || 'your_storage_index_canister',
  
  // Optional Configuration
  OPENCHAT_WEBHOOK_SECRET: process.env.OPENCHAT_WEBHOOK_SECRET || 'your_webhook_secret',
  OPENCHAT_WEBHOOK_PORT: process.env.OPENCHAT_WEBHOOK_PORT || '3001',
  
  // AI Configuration (for enhanced plugin)
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || 'your_openai_api_key',
  ENABLE_AI_RESPONSES: process.env.ENABLE_AI_RESPONSES || 'true',
  MAX_MESSAGE_LENGTH: process.env.MAX_MESSAGE_LENGTH || '2000',
};

// Example 5: Custom Actions for OpenChat
export const customOpenChatActions = [
  {
    name: 'CUSTOM_OPENCHAT_ACTION',
    similes: ['CUSTOM_ACTION', 'SPECIAL_ACTION'],
    description: 'A custom action for OpenChat interactions',
    
    validate: async (runtime: any, message: any, state: any) => {
      // Custom validation logic
      return message.content.text?.includes('custom');
    },
    
    handler: async (runtime: any, message: any, state: any, options: any, callback: any) => {
      try {
        // Custom action logic
        const responseText = `Custom action executed: ${message.content.text}`;
        
        const responseContent = {
          text: responseText,
          actions: ['CUSTOM_OPENCHAT_ACTION'],
          source: 'openchat',
        };
        
        await callback(responseContent);
        
        return {
          text: 'Custom action completed successfully',
          values: { success: true },
          data: { actionName: 'CUSTOM_OPENCHAT_ACTION' },
          success: true,
        };
      } catch (error) {
        return {
          text: 'Custom action failed',
          values: { success: false },
          data: { error: error.message },
          success: false,
          error: error,
        };
      }
    },
    
    examples: [
      [
        {
          name: '{{name1}}',
          content: { text: 'Execute custom action' },
        },
        {
          name: '{{name2}}',
          content: { text: 'Custom action executed: Execute custom action' },
        },
      ],
    ],
  },
];

// Example 6: Testing the Plugin
export async function testOpenChatPlugin() {
  console.log('Testing OpenChat Plugin...');
  
  // Create agent with plugin
  const agent = createBasicOpenChatAgent();
  
  // Test configuration
  console.log('Environment config:', environmentConfig);
  
  // Test plugin initialization
  try {
    await openchatPlugin.init?.(environmentConfig);
    console.log('✅ Plugin initialized successfully');
  } catch (error) {
    console.error('❌ Plugin initialization failed:', error);
  }
  
  // Test service start
  try {
    const service = await openchatPlugin.services?.[0]?.start?.(agent.runtime);
    console.log('✅ Service started successfully');
    
    // Stop service after test
    await openchatPlugin.services?.[0]?.stop?.(agent.runtime);
    console.log('✅ Service stopped successfully');
  } catch (error) {
    console.error('❌ Service start/stop failed:', error);
  }
  
  console.log('OpenChat Plugin test completed');
}

// Example 7: Webhook Setup Instructions
export const webhookSetupInstructions = `
# OpenChat Webhook Setup

## 1. Deploy your ElizaOS agent with the OpenChat plugin
- Ensure all environment variables are set
- Start the agent with the plugin enabled

## 2. Configure OpenChat webhook
- Set webhook URL to: https://your-domain.com/openchat/webhook
- Configure webhook secret (optional but recommended)
- Enable message events

## 3. Test the integration
- Send a message to your OpenChat bot
- Check the agent logs for incoming messages
- Verify responses are sent back to OpenChat

## 4. Monitor health
- Check health endpoint: https://your-domain.com/openchat/health
- Monitor logs for any errors
- Verify message flow is working correctly
`;

// Example 8: Error Handling Best Practices
export const errorHandlingExamples = {
  // Handle webhook signature validation errors
  webhookError: (error: Error) => {
    console.error('Webhook error:', error.message);
    // Log to monitoring service
    // Send alert to administrators
  },
  
  // Handle message processing errors
  messageError: (error: Error, message: any) => {
    console.error('Message processing error:', error.message, message);
    // Retry logic if appropriate
    // Fallback response
  },
  
  // Handle service connection errors
  connectionError: (error: Error) => {
    console.error('Connection error:', error.message);
    // Implement reconnection logic
    // Notify about service status
  },
};

// Example 9: Performance Monitoring
export const performanceMonitoring = {
  // Track message processing time
  trackMessageProcessing: async (messageId: string, processingTime: number) => {
    console.log(`Message ${messageId} processed in ${processingTime}ms`);
    // Send metrics to monitoring service
  },
  
  // Track active sessions
  trackActiveSessions: (sessionCount: number) => {
    console.log(`Active OpenChat sessions: ${sessionCount}`);
    // Monitor memory usage
    // Alert if too many sessions
  },
  
  // Track error rates
  trackErrorRate: (errorCount: number, totalRequests: number) => {
    const errorRate = (errorCount / totalRequests) * 100;
    console.log(`Error rate: ${errorRate.toFixed(2)}%`);
    // Alert if error rate is too high
  },
};

// Example 10: Deployment Checklist
export const deploymentChecklist = [
  '✅ Environment variables configured',
  '✅ OpenChat credentials valid',
  '✅ Webhook URL accessible',
  '✅ Plugin dependencies installed',
  '✅ Agent configuration correct',
  '✅ Health endpoint responding',
  '✅ Message flow tested',
  '✅ Error handling verified',
  '✅ Monitoring configured',
  '✅ Documentation updated',
];

// Run test if this file is executed directly
if (require.main === module) {
  testOpenChatPlugin().catch(console.error);
}