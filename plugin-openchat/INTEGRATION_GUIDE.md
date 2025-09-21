# ElizaOS OpenChat Plugin Integration Guide

## Overview

This plugin enables ElizaOS agents to interact with OpenChat through bots, providing seamless bidirectional communication between the two platforms. The plugin acts as a bridge, allowing AI agents to send and receive messages, handle commands, and process notifications from OpenChat users.

## Key Features

- **Bidirectional Message Exchange**: Send and receive messages between ElizaOS and OpenChat
- **Command Processing**: Handle OpenChat bot commands through ElizaOS actions
- **Real-time Notifications**: Process OpenChat events and notifications
- **Service Management**: Dedicated OpenChat service for managing bot interactions
- **Provider Integration**: Access OpenChat context and chat information
- **HTTP API**: RESTful endpoints for bot definition and command execution
- **Error Handling**: Comprehensive error handling and logging

## Architecture

### Components

1. **OpenChatService**: Main service managing bot interactions and HTTP server
2. **sendOpenChatMessageAction**: Action for sending messages to OpenChat
3. **openChatProvider**: Provider for accessing OpenChat context
4. **HTTP Server**: Express server handling OpenChat webhooks and commands

### Message Flow

```
OpenChat User → OpenChat Platform → Webhook → ElizaOS Plugin → ElizaOS Runtime → Response → OpenChat User
```

1. User sends message in OpenChat
2. OpenChat sends notification to `/notify` endpoint
3. Plugin processes message and creates ElizaOS Memory object
4. ElizaOS processes message through its runtime
5. Response is sent back to OpenChat via BotClient

## Installation

```bash
npm install plugin-openchat
```

## Configuration

### Environment Variables

Set up the following environment variables:

```bash
# Required OpenChat Configuration
OC_PUBLIC=your_openchat_public_key
IC_HOST=https://ic0.app
IDENTITY_PRIVATE=your_identity_private_key
STORAGE_INDEX_CANISTER=your_storage_canister_id

# Optional Configuration
OPENCHAT_BOT_PORT=3000
```

### ElizaOS Configuration

Add the plugin to your ElizaOS configuration:

```typescript
import { openChatPlugin } from 'plugin-openchat';

const config = {
  plugins: [openChatPlugin],
  // ... other configuration
};
```

## Usage

### Bot Registration

1. Deploy your ElizaOS agent with this plugin
2. Use the `/bot_definition` endpoint to get bot configuration
3. Register the bot in OpenChat using the provided configuration
4. Set up webhook URLs pointing to your deployed agent

### API Endpoints

- `GET /bot_definition` - Bot configuration for OpenChat
- `POST /execute_command` - Execute bot commands
- `POST /notify` - Handle OpenChat notifications
- `GET /health` - Health check endpoint
- `GET /api/openchat/status` - Plugin status
- `GET /api/openchat/health` - Service health

### Commands

The plugin supports the following OpenChat commands:

- **`/chat <message>`**: Send a message to the AI assistant

### Actions

The plugin provides the following ElizaOS actions:

- **`SEND_OPENCHAT_MESSAGE`**: Send messages to OpenChat chats

### Providers

The plugin provides the following providers:

- **`OPENCHAT_PROVIDER`**: Access OpenChat context and chat information

## Development

### Building

```bash
npm run build
```

### Testing

```bash
npm test
```

### Development Mode

```bash
npm run dev
```

## Integration Steps

### 1. Set Up OpenChat Bot

1. Create a bot in OpenChat
2. Get the required credentials (public key, private key, canister ID)
3. Configure webhook URLs

### 2. Deploy ElizaOS Agent

1. Install the plugin
2. Configure environment variables
3. Deploy your agent with the plugin enabled

### 3. Configure Webhooks

Set up OpenChat to send notifications to:
- `https://your-domain.com/notify` - For message notifications
- `https://your-domain.com/execute_command` - For command execution

### 4. Test Integration

1. Send a message in OpenChat
2. Verify the message is processed by ElizaOS
3. Check that responses are sent back to OpenChat

## Error Handling

The plugin includes comprehensive error handling for:
- Invalid configuration validation
- Network error recovery
- Message processing errors
- Service initialization failures
- Missing dependencies

## Security Considerations

- JWT token validation for command execution
- Signature verification for notifications
- Environment variable validation
- Input sanitization
- Secure credential management

## Troubleshooting

### Common Issues

1. **Configuration Errors**: Ensure all required environment variables are set
2. **Network Issues**: Check IC host connectivity
3. **Authentication**: Verify OpenChat credentials and permissions
4. **Port Conflicts**: Ensure the bot port is available
5. **Webhook Issues**: Verify webhook URLs are accessible

### Debug Mode

Enable debug logging by setting the log level to debug in your ElizaOS configuration.

## Examples

### Basic Message Handling

```typescript
// The plugin automatically handles incoming OpenChat messages
// and processes them through ElizaOS runtime
```

### Custom Actions

```typescript
// You can create custom actions that interact with OpenChat
const customAction: Action = {
  name: 'CUSTOM_OPENCHAT_ACTION',
  description: 'Custom action for OpenChat',
  validate: async (runtime, message, state) => {
    return message.content.source === 'openchat';
  },
  handler: async (runtime, message, state, options, callback) => {
    // Your custom logic here
    const openChatService = runtime.getService('openchat') as OpenChatService;
    await openChatService.sendMessage('chat-id', 'Custom message');
    
    return {
      text: 'Custom action executed',
      success: true,
    };
  },
};
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

UNLICENSED

## Support

For issues and questions:
- Check the ElizaOS documentation
- Review OpenChat bot client documentation
- Open an issue in the repository