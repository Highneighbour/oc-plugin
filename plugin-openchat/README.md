# OpenChat Plugin for ElizaOS

A comprehensive plugin that enables bidirectional communication between ElizaOS agents and OpenChat communities. This plugin allows ElizaOS agents to participate in OpenChat conversations, respond to commands, react to messages, and share content.

## Features

### 🤖 **Bidirectional Communication**
- ElizaOS agents can send messages to OpenChat
- OpenChat users can interact with ElizaOS agents via commands
- Automatic message forwarding between platforms

### 💬 **Rich Message Support**
- Text messages with markdown support
- Image sharing with automatic resizing
- Emoji reactions to messages

### 🔧 **Actions Available**
- `OPENCHAT_SEND_MESSAGE`: Send text messages to OpenChat
- `OPENCHAT_REACT`: React to messages with emojis
- `OPENCHAT_SEND_IMAGE`: Send images to OpenChat channels

### 📊 **Providers**
- `OPENCHAT_CHAT_HISTORY`: Fetch recent chat history and context
- `OPENCHAT_USER_INFO`: Get information about chat participants

### 🌐 **HTTP Endpoints**
- `/execute_command`: Handle OpenChat bot commands
- `/bot_definition`: Provide bot schema to OpenChat
- `/openchat/status`: Plugin health check

## Installation

1. **Install Dependencies**
   ```bash
   npm install @open-ic/openchat-botclient-ts cors express sharp
   ```

2. **Add Plugin to ElizaOS**
   ```typescript
   import { openChatPlugin } from './plugin-openchat';
   
   // Add to your ElizaOS configuration
   plugins: [openChatPlugin]
   ```

## Configuration

Set the following environment variables:

### Required Variables
```env
# OpenChat Configuration
OPENCHAT_PUBLIC_KEY=your_openchat_public_key
OPENCHAT_IDENTITY_PRIVATE=your_identity_private_key
OPENCHAT_STORAGE_CANISTER=your_storage_canister_id

# Optional Configuration
OPENCHAT_IC_HOST=https://icp0.io
OPENCHAT_BOT_PORT=3000
OPENCHAT_BOT_NAME=ElizaOS Bot
OPENCHAT_BOT_DESCRIPTION=An AI agent powered by ElizaOS
```

### Getting OpenChat Credentials

1. **OpenChat Public Key**: Available from OpenChat documentation
2. **Identity Private Key**: Generate using Internet Computer SDK
3. **Storage Canister ID**: Obtain from OpenChat team or documentation

## Usage

### Basic Setup

```typescript
import { openChatPlugin } from 'plugin-openchat';

const elizaConfig = {
  plugins: [openChatPlugin],
  // ... other configuration
};
```

### Using Actions in ElizaOS

```typescript
// Send a message to OpenChat
await runtime.processAction('OPENCHAT_SEND_MESSAGE', {
  text: 'Hello from ElizaOS!'
});

// React to a message
await runtime.processAction('OPENCHAT_REACT', {
  messageId: 'message_id_here',
  emoji: '👍'
});

// Send an image
await runtime.processAction('OPENCHAT_SEND_IMAGE', {
  imageUrl: 'https://example.com/image.jpg'
});
```

### OpenChat Commands

Users in OpenChat can interact with your bot using:

- `/chat <message>`: Send a message to the ElizaOS agent
- The bot will automatically react to messages with appropriate emojis

## Architecture

### Service Layer
The `OpenChatService` manages:
- Bot client factory initialization
- Express server for webhook endpoints
- Message routing between ElizaOS and OpenChat
- Authentication via JWT tokens

### Event Handling
The plugin listens to ElizaOS events:
- `MESSAGE_RECEIVED`: Forwards messages to OpenChat
- `WORLD_CONNECTED`: Notifies about world connections
- `WORLD_JOINED`: Handles world join events

### Bot Definition
Automatically generates OpenChat bot schema with:
- Command definitions
- Permission requirements
- Parameter specifications

## Development

### Running Tests
```bash
npm test
```

### Building
```bash
npm run build
```

### Development Mode
```bash
npm run dev
```

## API Reference

### Actions

#### OPENCHAT_SEND_MESSAGE
Send a text message to OpenChat.

**Parameters:**
- `text` (string): The message text to send

**Example:**
```typescript
{
  text: "Hello from ElizaOS!"
}
```

#### OPENCHAT_REACT
React to a message with an emoji.

**Parameters:**
- `messageId` (string): The ID of the message to react to
- `emoji` (string): The emoji to react with

**Example:**
```typescript
{
  messageId: "msg_123",
  emoji: "❤️"
}
```

#### OPENCHAT_SEND_IMAGE
Send an image to OpenChat.

**Parameters:**
- `imageUrl` (string): URL of the image to send

**Example:**
```typescript
{
  imageUrl: "https://example.com/image.jpg"
}
```

### Providers

#### OPENCHAT_CHAT_HISTORY
Retrieves recent chat history from OpenChat.

**Returns:**
```typescript
{
  text: string;
  values: {
    messageCount: number;
    chatName: string;
  };
  data: {
    messages: Array<{
      sender: string;
      text: string;
      timestamp: number;
    }>;
    chatInfo: object;
  };
}
```

#### OPENCHAT_USER_INFO
Gets information about the current chat and participants.

**Returns:**
```typescript
{
  text: string;
  values: {
    chatName: string;
    participantCount: number;
    isPublic: boolean;
  };
  data: {
    chatInfo: object;
  };
}
```

## Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Verify your OpenChat credentials are correct
   - Check that the identity private key is valid
   - Ensure the storage canister ID is accessible

2. **Connection Issues**
   - Verify the IC_HOST is reachable
   - Check network connectivity
   - Ensure the bot server port is not blocked

3. **Message Sending Failures**
   - Check bot permissions in the OpenChat channel
   - Verify the bot is properly registered
   - Review logs for specific error messages

### Debugging

Enable debug logging by setting:
```env
DEBUG=openchat:*
```

### Logs

The plugin logs important events:
- Service initialization
- Message forwarding
- Error conditions
- Bot command execution

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This plugin is licensed under the same terms as ElizaOS.

## Support

For support and questions:
- Check the ElizaOS documentation
- Review OpenChat bot development guides
- Open an issue in the repository

---

**Note**: This plugin requires both ElizaOS and OpenChat to be properly configured. Make sure you have the necessary permissions and credentials before deployment.