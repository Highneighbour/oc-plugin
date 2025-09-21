# ElizaOS OpenChat Plugin

A comprehensive plugin that enables ElizaOS agents to interact with OpenChat through bots, providing seamless integration between the two platforms.

## Description

This plugin bridges ElizaOS and OpenChat, allowing AI agents to:
- Send and receive messages through OpenChat bots
- Handle OpenChat commands and notifications
- Process user interactions in real-time
- Maintain conversation context across platforms

## Features

- **Message Handling**: Bidirectional message exchange between ElizaOS and OpenChat
- **Command Processing**: Handle OpenChat bot commands through ElizaOS actions
- **Real-time Notifications**: Process OpenChat events and notifications
- **Service Management**: Dedicated OpenChat service for managing bot interactions
- **Provider Integration**: Access OpenChat context and chat information
- **HTTP API**: RESTful endpoints for bot definition and command execution
- **Error Handling**: Comprehensive error handling and logging

## Installation

```bash
npm install plugin-openchat
```

## Configuration

The plugin requires the following environment variables:

```bash
# OpenChat Configuration
OC_PUBLIC=your_openchat_public_key
IC_HOST=https://ic0.app
IDENTITY_PRIVATE=your_identity_private_key
STORAGE_INDEX_CANISTER=your_storage_canister_id
OPENCHAT_BOT_PORT=3000
```

## Usage

### Basic Setup

Add the plugin to your ElizaOS configuration:

```typescript
import { openChatPlugin } from 'plugin-openchat';

const config = {
  plugins: [openChatPlugin],
  // ... other configuration
};
```

### Environment Variables

Set up your environment variables:

```bash
export OC_PUBLIC="your_openchat_public_key"
export IC_HOST="https://ic0.app"
export IDENTITY_PRIVATE="your_identity_private_key"
export STORAGE_INDEX_CANISTER="your_storage_canister_id"
export OPENCHAT_BOT_PORT="3000"
```

### Bot Definition

The plugin automatically provides a bot definition endpoint at `/bot_definition` that OpenChat can use to register your bot.

### Commands

The plugin supports the following OpenChat commands:

- **`/chat <message>`**: Send a message to the AI assistant

### API Endpoints

- `GET /bot_definition` - Bot configuration for OpenChat
- `POST /execute_command` - Execute bot commands
- `POST /notify` - Handle OpenChat notifications
- `GET /health` - Health check endpoint
- `GET /api/openchat/status` - Plugin status
- `GET /api/openchat/health` - Service health

## Architecture

### Components

1. **OpenChatService**: Main service managing bot interactions
2. **sendOpenChatMessageAction**: Action for sending messages to OpenChat
3. **openChatProvider**: Provider for accessing OpenChat context
4. **HTTP Server**: Express server handling OpenChat webhooks and commands

### Message Flow

1. User sends message in OpenChat
2. OpenChat sends notification to `/notify` endpoint
3. Plugin processes message and creates ElizaOS Memory object
4. ElizaOS processes message through its runtime
5. Response is sent back to OpenChat via BotClient

### Event Handling

The plugin handles the following ElizaOS events:
- `MESSAGE_RECEIVED`: Process incoming OpenChat messages
- `VOICE_MESSAGE_RECEIVED`: Handle voice messages
- `WORLD_CONNECTED`: Log world connections
- `WORLD_JOINED`: Log world joins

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

## Integration with OpenChat

### Bot Registration

1. Deploy your ElizaOS agent with this plugin
2. Use the `/bot_definition` endpoint to get bot configuration
3. Register the bot in OpenChat using the provided configuration
4. Set up webhook URLs pointing to your deployed agent

### Webhook Configuration

Configure OpenChat to send notifications to:
- `https://your-domain.com/notify` - For message notifications
- `https://your-domain.com/execute_command` - For command execution

## Error Handling

The plugin includes comprehensive error handling:
- Invalid configuration validation
- Network error recovery
- Message processing errors
- Service initialization failures

## Logging

The plugin uses ElizaOS's built-in logger for:
- Service lifecycle events
- Message processing
- Error tracking
- Debug information

## Security

- JWT token validation for command execution
- Signature verification for notifications
- Environment variable validation
- Input sanitization

## Troubleshooting

### Common Issues

1. **Configuration Errors**: Ensure all required environment variables are set
2. **Network Issues**: Check IC host connectivity
3. **Authentication**: Verify OpenChat credentials and permissions
4. **Port Conflicts**: Ensure the bot port is available

### Debug Mode

Enable debug logging by setting the log level to debug in your ElizaOS configuration.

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