# Installation Guide - OpenChat Plugin for ElizaOS

## Quick Start

This plugin enables bidirectional communication between ElizaOS agents and OpenChat communities. Follow these steps to get started:

### 1. Prerequisites

- Node.js 18+ 
- ElizaOS installed and configured
- OpenChat account and bot credentials

### 2. Install Dependencies

```bash
# Install the required packages
npm install @open-ic/openchat-botclient-ts cors express sharp zod

# Or if using the plugin as-is:
npm install
```

### 3. Configure Environment Variables

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` with your OpenChat credentials:
```env
# Required
OPENCHAT_PUBLIC_KEY=your_openchat_public_key
OPENCHAT_IDENTITY_PRIVATE=your_identity_private_key  
OPENCHAT_STORAGE_CANISTER=your_storage_canister_id

# Optional
OPENCHAT_IC_HOST=https://icp0.io
OPENCHAT_BOT_PORT=3000
OPENCHAT_BOT_NAME=ElizaOS Bot
OPENCHAT_BOT_DESCRIPTION=An AI agent powered by ElizaOS
```

### 4. Integration with ElizaOS

Add the plugin to your ElizaOS configuration:

```typescript
import { openChatPlugin } from 'plugin-openchat';

const agentConfig = {
  plugins: [
    openChatPlugin,
    // ... other plugins
  ],
  // ... rest of config
};
```

### 5. Getting OpenChat Credentials

#### OpenChat Public Key
- Available from OpenChat documentation or team
- Used for verifying communications with OpenChat backend

#### Identity Private Key  
- Generate using Internet Computer SDK:
```bash
dfx identity new openchat-bot
dfx identity use openchat-bot
dfx identity export openchat-bot
```

#### Storage Canister ID
- Obtain from OpenChat team or documentation
- Required for storing bot data and messages

### 6. Run Your Bot

Start your ElizaOS agent with the OpenChat plugin:
```bash
npm start
# or
npm run dev
```

The plugin will:
- Start an HTTP server on the configured port (default: 3000)
- Expose webhook endpoints for OpenChat integration
- Enable bidirectional message forwarding

### 7. Register Bot with OpenChat

1. Deploy your bot server to a publicly accessible URL
2. Register the bot with OpenChat using your webhook URL
3. Configure the bot permissions and commands in OpenChat

## Available Features

### Actions
- **OPENCHAT_SEND_MESSAGE**: Send messages to OpenChat
- **OPENCHAT_REACT**: React to messages with emojis  
- **OPENCHAT_SEND_IMAGE**: Send images to OpenChat channels

### Providers
- **OPENCHAT_CHAT_HISTORY**: Fetch recent chat history
- **OPENCHAT_USER_INFO**: Get chat and participant information

### HTTP Endpoints
- `POST /execute_command`: Handle OpenChat bot commands
- `GET /bot_definition`: Provide bot schema to OpenChat
- `GET /openchat/status`: Health check endpoint

## Development Notes

The current implementation includes mock objects for development purposes. To use in production:

1. **Install Real Dependencies**:
   ```bash
   npm install @open-ic/openchat-botclient-ts express cors sharp
   ```

2. **Replace Mock Imports**: Update the imports in `src/plugin.ts` to use real packages instead of mocks

3. **Enable Sharp**: Uncomment the sharp image processing code in the `resizeImage` function

4. **Connect ElizaOS Runtime**: Replace the mock `processText` calls with real ElizaOS runtime methods

## Troubleshooting

### Common Issues

1. **Authentication Errors**: Verify your OpenChat credentials
2. **Port Conflicts**: Change `OPENCHAT_BOT_PORT` if 3000 is in use
3. **Network Issues**: Ensure your bot server is publicly accessible

### Debug Mode

Enable detailed logging:
```env
DEBUG=openchat:*
```

### Health Check

Test your bot server:
```bash
curl http://localhost:3000/openchat/status
```

## Support

- Check the main README.md for detailed API documentation
- Review the example-usage.ts file for integration examples
- Open issues for bugs or feature requests

---

**Ready to connect ElizaOS with OpenChat!** 🚀