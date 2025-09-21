# OpenChat ElizaOS Plugin

This plugin enables ElizaOS agents to operate through OpenChat bots, providing seamless integration between the ElizaOS AI framework and the OpenChat decentralized messaging platform.

## Features

- **OpenChat Bot Integration**: Full integration with OpenChat's bot SDK
- **JWT Authentication**: Secure authentication using OpenChat's JWT system
- **Message Processing**: Real-time message processing and response generation
- **Memory Management**: Persistent conversation memory across interactions
- **Webhook Support**: HTTP webhook endpoints for external integrations
- **Typing Indicators**: Support for typing indicators in conversations
- **Error Handling**: Robust error handling and recovery mechanisms

## Installation

1. Install the plugin:
```bash
npm install @elizaos/plugin-openchat
```

2. Add the plugin to your ElizaOS character configuration:
```typescript
import { openChatPlugin } from '@elizaos/plugin-openchat';

export const character = {
  name: 'MyAgent',
  plugins: [
    '@elizaos/plugin-openai',
    openChatPlugin
  ]
};
```

## Configuration

Create a `.env` file with the following configuration:

```env
# OpenChat Configuration
OPENCHAT_PUBLIC_KEY=your_openchat_public_key_here
IC_HOST=https://ic0.app
IDENTITY_PRIVATE_KEY=your_identity_private_key_here
OPENSTORAGE_CANISTER_ID=your_openstorage_canister_id_here

# Bot Configuration
BOT_PORT=3000
ELIZAOS_API_URL=http://localhost:3001
```

### Getting OpenChat Configuration

1. Go to your OpenChat user profile
2. Navigate to the "Advanced" section
3. Click on "Bot client data" to get:
   - OpenChat Public Key
   - Identity Private Key
   - OpenStorage Canister ID

## Usage

### Basic Setup

1. **Start ElizaOS Agent**: Start your ElizaOS agent with the OpenChat plugin enabled
2. **Deploy OpenChat Bot**: The plugin automatically creates and starts an OpenChat bot server
3. **Register Bot**: Register the bot in OpenChat using the `/register_bot` command
4. **Add to Group**: Add the bot to your OpenChat group

### Available Actions

The plugin provides several actions that can be used by ElizaOS agents:

- **SEND_OPENCHAT_MESSAGE**: Send a message to an OpenChat user
- **GET_OPENCHAT_USER_INFO**: Get information about an OpenChat user
- **GET_OPENCHAT_CHAT_INFO**: Get information about an OpenChat chat

### API Endpoints

The plugin exposes several HTTP endpoints:

- `POST /openchat/webhook`: Webhook endpoint for incoming OpenChat messages
- `GET /openchat/status`: Get the status of the OpenChat bot
- `POST /openchat/send-message`: Send a message to an OpenChat chat

## Architecture

The plugin consists of several components:

1. **OpenChatBot**: Express server handling OpenChat bot communication
2. **Actions**: ElizaOS actions for OpenChat interactions
3. **Services**: Background services for bot management
4. **Routes**: HTTP routes for external integrations

## Development

### Building the Plugin

```bash
npm run build
```

### Running in Development Mode

```bash
npm run dev
```

### Testing

```bash
npm test
```

## Deployment

### OpenChat Bot Registration

1. Deploy your ElizaOS agent with the OpenChat plugin
2. Note the bot's endpoint URL (usually `http://your-server:3000`)
3. In OpenChat, use `/register_bot` command with:
   - Bot name
   - Principal ID
   - Endpoint URL

### Environment Setup

Ensure your deployment environment has:
- Node.js 18+ 
- Access to Internet Computer network
- Valid OpenChat credentials

## Troubleshooting

### Common Issues

1. **JWT Authentication Errors**: Verify your OpenChat credentials are correct
2. **Connection Issues**: Check that your bot server is accessible from OpenChat
3. **Memory Issues**: Ensure your ElizaOS agent has proper memory configuration

### Debug Mode

Enable debug logging by setting:
```env
DEBUG=openchat-plugin:*
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For support and questions:
- Open an issue on GitHub
- Join the ElizaOS Discord community
- Check the ElizaOS documentation