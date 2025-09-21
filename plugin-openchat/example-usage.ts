/**
 * Example usage of the OpenChat plugin with ElizaOS
 * 
 * This file demonstrates how to integrate the OpenChat plugin
 * into your ElizaOS agent configuration.
 */

import { openChatPlugin } from './src/index.ts';

// Example ElizaOS agent configuration with OpenChat plugin
export const exampleAgentConfig = {
  name: 'OpenChatAgent',
  description: 'An AI agent that communicates via OpenChat',
  
  // Include the OpenChat plugin
  plugins: [
    openChatPlugin,
    // ... other plugins
  ],
  
  // Environment variables needed (set these in your .env file)
  requiredEnvVars: [
    'OPENCHAT_PUBLIC_KEY',
    'OPENCHAT_IDENTITY_PRIVATE', 
    'OPENCHAT_STORAGE_CANISTER',
  ],
  
  // Optional environment variables
  optionalEnvVars: [
    'OPENCHAT_IC_HOST',
    'OPENCHAT_BOT_PORT',
    'OPENCHAT_BOT_NAME',
    'OPENCHAT_BOT_DESCRIPTION',
  ],
};

// Example of manually triggering OpenChat actions
export async function exampleUsage(runtime: any) {
  // Send a message to OpenChat
  await runtime.processAction('OPENCHAT_SEND_MESSAGE', {
    text: 'Hello from ElizaOS! I am now connected to OpenChat.',
  });

  // Get chat history
  const chatHistory = await runtime.processProvider('OPENCHAT_CHAT_HISTORY');
  console.log('Recent messages:', chatHistory.data.messages);

  // React to a message (you would get the messageId from chat events)
  // await runtime.processAction('OPENCHAT_REACT', {
  //   messageId: 'some_message_id',
  //   emoji: '🎉'
  // });

  // Send an image
  // await runtime.processAction('OPENCHAT_SEND_IMAGE', {
  //   imageUrl: 'https://example.com/celebration.jpg'
  // });
}

// Example of handling incoming OpenChat messages
export function setupOpenChatEventHandlers(runtime: any) {
  // The plugin automatically handles MESSAGE_RECEIVED events
  // and forwards them between ElizaOS and OpenChat
  
  runtime.on('MESSAGE_RECEIVED', (params: any) => {
    if (params.message.content.source === 'openchat') {
      console.log('Received message from OpenChat:', params.message.content.text);
      
      // The message will be automatically processed by ElizaOS
      // and responses will be sent back to OpenChat
    }
  });
}

// Example bot definition that will be exposed to OpenChat
export const exampleBotDefinition = {
  description: 'An AI agent powered by ElizaOS',
  commands: [
    {
      name: 'chat',
      description: 'Chat with the AI agent',
      params: [
        {
          name: 'prompt',
          required: true,
          description: 'Your message to the AI',
          placeholder: 'Ask me anything...',
        }
      ]
    }
  ]
};

export default exampleAgentConfig;