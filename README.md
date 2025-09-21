# ElizaOS OpenChat Plugin

This plugin enables ElizaOS agents to interact with OpenChat through bots, similar to how the telegram plugin works. It provides seamless communication between ElizaOS and OpenChat platforms.

## Features

- **Bidirectional Communication**: Send and receive messages between ElizaOS and OpenChat
- **Message Handling**: Process text and image messages from OpenChat
- **Reactions**: Add reactions to OpenChat messages
- **Webhook Integration**: Real-time message processing via webhooks
- **Service Management**: Background service for managing OpenChat connections
- **Actions**: Custom ElizaOS actions for OpenChat interactions
- **Providers**: Information providers for OpenChat chat data

## Installation

1. Install the required dependencies:
```bash
npm install @elizaos/core @open-ic/openchat-botclient-ts express zod
```

2. Add the plugin to your ElizaOS agent configuration.

## Configuration

Set the following environment variables:

```bash
# OpenChat Configuration
OC_PUBLIC=your_openchat_public_key
IC_HOST=your_ic_host
IDENTITY_PRIVATE=your_identity_private_key
STORAGE_INDEX_CANISTER=your_storage_index_canister_id

# Optional Configuration
OPENCHAT_WEBHOOK_SECRET=your_webhook_secret
OPENCHAT_WEBHOOK_PORT=3001
```

## Usage

### Basic Setup

```typescript
import openchatPlugin from './elizaos-openchat-plugin';

// Add to your agent configuration
const agent = {
  // ... other config
  plugins: [openchatPlugin],
};
```

### Available Actions

#### SEND_OPENCHAT_MESSAGE
Sends a text message to OpenChat.

```typescript
// The agent can use this action to send messages
{
  name: 'SEND_OPENCHAT_MESSAGE',
  description: 'Sends a text message to OpenChat'
}
```

#### ADD_OPENCHAT_REACTION
Adds a reaction to an OpenChat message.

```typescript
// The agent can use this action to add reactions
{
  name: 'ADD_OPENCHAT_REACTION',
  description: 'Adds a reaction to an OpenChat message'
}
```

### Available Providers

#### OPENCHAT_PROVIDER
Provides information about OpenChat chats and messages.

### Service

#### OpenChatService
Manages OpenChat connections and handles webhook events.

## API Endpoints

The plugin exposes the following endpoints:

- `POST /openchat/webhook` - Webhook endpoint for receiving OpenChat notifications
- `GET /openchat/health` - Health check endpoint

## Message Flow

1. **Incoming Messages**: OpenChat sends messages via webhook → Plugin processes → ElizaOS agent handles
2. **Outgoing Messages**: ElizaOS agent generates response → Plugin sends to OpenChat via BotClient

## Error Handling

The plugin includes comprehensive error handling:
- Webhook signature validation
- Message processing errors
- Connection management
- Graceful service shutdown

## Development

### Building
```bash
npm run build
```

### Development Mode
```bash
npm run dev
```

### Testing
```bash
npm test
```

## Security Considerations

- Webhook signatures are validated for security
- Environment variables are used for sensitive configuration
- Input validation is performed on all messages
- Error handling prevents information leakage

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

For issues and questions:
- Create an issue in the repository
- Check the ElizaOS documentation
- Join the ElizaOS community

## Changelog

### v1.0.0
- Initial release
- Basic message sending and receiving
- Reaction support
- Webhook integration
- Service management