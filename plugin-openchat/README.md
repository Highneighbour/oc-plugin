# OpenChat Plugin for ElizaOS

A comprehensive plugin that enables ElizaOS agents to integrate seamlessly with OpenChat, the decentralized messaging platform on the Internet Computer. This plugin allows agents to send and receive messages, handle commands, and perform all bot functionalities within OpenChat conversations.

## Overview

The OpenChat plugin provides:

- **Bidirectional Communication**: Send and receive messages between ElizaOS agents and OpenChat
- **Command Processing**: Handle OpenChat bot commands with full argument parsing
- **Event Handling**: React to OpenChat events like user joins, messages, and notifications
- **Autonomous Messaging**: Send messages independently to OpenChat conversations
- **JWT Authentication**: Secure communication using OpenChat's JWT system
- **Real-time Status**: Monitor connection status and active conversations

## Features

- ✅ Full OpenChat bot client integration
- ✅ Command execution with argument parsing
- ✅ Message routing between OpenChat and ElizaOS
- ✅ Event-driven architecture
- ✅ Autonomous messaging capabilities
- ✅ Connection status monitoring
- ✅ Comprehensive error handling
- ✅ TypeScript support with full type safety

## Installation

1. **Install the plugin:**

   ```bash
   npm install plugin-openchat
   ```

2. **Install dependencies:**

   ```bash
   bun install
   ```

## Configuration

### Environment Variables

Set up the following environment variables for OpenChat integration:

```bash
# Required OpenChat Configuration
OC_PUBLIC=your_openchat_public_key
IC_HOST=https://ic0.app  # or your IC host
IDENTITY_PRIVATE=your_bot_private_key
STORAGE_INDEX_CANISTER=your_storage_canister_id

# Optional Configuration
OPENCHAT_BOT_PORT=3001  # Default bot server port
```

### Getting Configuration Values

1. **Navigate to OpenChat** in your target environment
2. **Open your user profile**
3. **Go to Advanced section**
4. **Click "Bot client data"** to get:
   - `OC_PUBLIC`: OpenChat public key
   - `STORAGE_INDEX_CANISTER`: Storage index canister ID
   - `IC_HOST`: Internet Computer host URL

### Generating Bot Identity

Generate a private key for your bot:

```bash
openssl ecparam -genkey -name secp256k1 -out private_key.pem
```

**⚠️ Important**: Keep your private key secure and never commit it to source control!

To get the principal for bot registration:

```bash
node ./scripts/report_principal.js path/to/private_key.pem
```

## Plugin Structure

```
plugin-openchat/
├── src/
│   ├── types.ts           # TypeScript interfaces and types
│   ├── service.ts         # OpenChat service implementation
│   ├── actions.ts         # ElizaOS actions for OpenChat
│   ├── providers.ts       # Context providers
│   ├── plugin.ts          # Main plugin definition
│   └── index.ts           # Plugin exports
├── package.json           # Dependencies and configuration
└── README.md             # This file
```

## Usage

### Basic Setup

```typescript
import { openChatPlugin } from 'plugin-openchat';

// Add to your ElizaOS configuration
const config = {
  plugins: [openChatPlugin],
  // ... other config
};
```

### Available Actions

#### Send Message to OpenChat

```typescript
// Agents can send messages to OpenChat conversations
await runtime.processAction('SEND_OPENCHAT_MESSAGE', {
  text: 'Hello OpenChat!',
  chatId: 'your-chat-id'
});
```

#### Get OpenChat Status

```typescript
// Check connection status
await runtime.processAction('GET_OPENCHAT_STATUS');
```

#### Handle OpenChat Commands

The plugin automatically handles incoming commands from OpenChat:

- `/help` - Show available commands
- `/status` - Check bot status  
- `/echo [message]` - Echo back messages
- Custom commands based on your agent's capabilities

### Available Providers

#### OpenChat Status Provider

Provides real-time connection information:

```typescript
const status = await runtime.getProvider('OPENCHAT_STATUS');
// Returns connection status, active connections, etc.
```

#### OpenChat Context Provider

Supplies conversation context:

```typescript
const context = await runtime.getProvider('OPENCHAT_CONTEXT');
// Returns chat ID, command info, platform details
```

#### OpenChat Capabilities Provider

Lists available bot capabilities:

```typescript
const capabilities = await runtime.getProvider('OPENCHAT_CAPABILITIES');
// Returns available commands, features, status
```

## API Endpoints

The plugin exposes several API endpoints:

### Command Execution
- **POST** `/api/openchat/execute_command`
- Processes commands from OpenChat with JWT authentication

### Event Notifications  
- **POST** `/api/openchat/notify`
- Receives event notifications from OpenChat

### Status Check
- **GET** `/api/openchat/status`
- Returns plugin and connection status

## OpenChat Bot Registration

1. **Generate your bot's private key** (see Configuration section)
2. **Get the principal** from your private key
3. **Register your bot** in OpenChat with:
   - Bot principal
   - Command endpoint: `https://your-domain.com/api/openchat/execute_command`
   - Notification endpoint: `https://your-domain.com/api/openchat/notify`

## Development

### Start Development Server

```bash
bun run dev
```

### Build Plugin

```bash
bun run build
```

### Run Tests

```bash
bun test
```

## Event Handling

The plugin handles various OpenChat events:

```typescript
// Message received from OpenChat
runtime.on('openchat:message', (data) => {
  // Process incoming message
});

// User joined chat
runtime.on('openchat:user_joined', (data) => {
  // Handle user join event
});

// Bot installed/uninstalled
runtime.on('openchat:bot_installed', (data) => {
  // Handle bot lifecycle events
});
```

## Error Handling

The plugin includes comprehensive error handling:

- **Connection Errors**: Automatic retry with backoff
- **Authentication Errors**: JWT validation and refresh
- **Message Failures**: Graceful degradation and user feedback
- **Service Errors**: Detailed logging and recovery

## Security Considerations

- **Private Key Management**: Store private keys securely using environment variables
- **JWT Validation**: All incoming requests are validated using OpenChat's public key
- **Rate Limiting**: Built-in protection against message spam
- **Input Sanitization**: All user inputs are validated and sanitized

## Troubleshooting

### Common Issues

1. **Connection Failed**
   - Verify environment variables are set correctly
   - Check IC_HOST URL is accessible
   - Ensure private key format is correct

2. **JWT Validation Error**
   - Verify OC_PUBLIC key matches your environment
   - Check system clock synchronization

3. **Command Not Working**
   - Ensure bot is properly registered in OpenChat
   - Verify endpoint URLs are accessible
   - Check bot permissions in the chat

### Debug Mode

Enable debug logging:

```bash
DEBUG=openchat:* bun run dev
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This plugin is part of the ElizaOS ecosystem and follows the same licensing terms.

## Support

For support and questions:
- ElizaOS Documentation
- OpenChat Developer Resources
- GitHub Issues

---

**Ready to connect your ElizaOS agents to OpenChat? Install the plugin and start building amazing conversational experiences on the Internet Computer!** 🚀
