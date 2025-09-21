import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { BotClientFactory } from '@open-ic/openchat-botclient-ts';
import axios from 'axios';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

// Initialize BotClientFactory
const factory = new BotClientFactory({
  openchatPublicKey: process.env.OPENCHAT_PUBLIC_KEY!,
  icHost: process.env.IC_HOST!,
  identityPrivateKey: process.env.IDENTITY_PRIVATE_KEY!,
  openStorageCanisterId: process.env.OPENSTORAGE_CANISTER_ID!,
});

// ElizaOS API URL
const ELIZAOS_API_URL = process.env.ELIZAOS_API_URL || 'http://localhost:3001';

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    elizaosUrl: ELIZAOS_API_URL
  });
});

// Main command execution endpoint
app.post('/execute_command', async (req, res) => {
  try {
    const { encodedJwt } = req.body;
    
    if (!encodedJwt) {
      return res.status(400).json({ error: 'JWT token required' });
    }

    // Create client from JWT
    const client = factory.createClientFromJwt(encodedJwt);
    
    // Extract command information (simplified)
    const command = extractCommandFromJwt(encodedJwt);
    
    // Send typing indicator
    await client.sendTyping(command.chatId);

    // Process command with ElizaOS
    const response = await processCommandWithElizaOS(command, client);
    
    res.status(200).json(response);
  } catch (error) {
    console.error('Error processing command:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Extract command from JWT (simplified implementation)
function extractCommandFromJwt(jwt: string) {
  try {
    const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64').toString());
    return {
      command: payload.command || 'chat',
      args: payload.args || [],
      userId: payload.userId || 'unknown',
      chatId: payload.chatId || 'unknown',
      messageId: payload.messageId || Date.now().toString()
    };
  } catch (error) {
    console.error('Error extracting command from JWT:', error);
    return {
      command: 'chat',
      args: [],
      userId: 'unknown',
      chatId: 'unknown',
      messageId: Date.now().toString()
    };
  }
}

// Process command with ElizaOS
async function processCommandWithElizaOS(command: any, client: any) {
  try {
    // Prepare message for ElizaOS
    const message = {
      id: command.messageId,
      content: command.args.join(' ') || command.command,
      senderId: command.userId,
      senderName: 'OpenChat User',
      chatId: command.chatId,
      timestamp: Date.now(),
      messageType: 'text'
    };

    // Send to ElizaOS API
    const elizaosResponse = await axios.post(
      `${ELIZAOS_API_URL}/api/process-message`,
      {
        message,
        context: {
          platform: 'openchat',
          chatId: command.chatId,
          userId: command.userId
        }
      },
      {
        timeout: 30000,
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    // Send response back to OpenChat
    if (elizaosResponse.data && elizaosResponse.data.response) {
      await client.sendMessage(elizaosResponse.data.response, command.chatId);
    }

    return {
      success: true,
      message: 'Command processed successfully',
      data: elizaosResponse.data
    };
  } catch (error) {
    console.error('Error processing command with ElizaOS:', error);
    
    // Send error message to user
    try {
      await client.sendMessage(
        'Sorry, I encountered an error processing your request. Please try again.',
        command.chatId
      );
    } catch (sendError) {
      console.error('Error sending error message:', sendError);
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Start server
const PORT = process.env.BOT_PORT || 3000;
app.listen(PORT, () => {
  console.log(`OpenChat bot server running on port ${PORT}`);
  console.log(`ElizaOS API URL: ${ELIZAOS_API_URL}`);
  console.log('Bot is ready to receive commands from OpenChat');
});

export default app;