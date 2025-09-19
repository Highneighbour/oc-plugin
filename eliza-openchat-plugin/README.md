# ElizaOS OpenChat Plugin

A plugin that enables ElizaOS agents to communicate through OpenChat, leveraging the OpenChat bot framework. This plugin allows agent developers to easily integrate their ElizaOS agents with OpenChat by simply installing the plugin and configuring environment variables.

## Features

- 🤖 **Easy Integration**: Simple setup for ElizaOS agents to work with OpenChat
- 🔌 **Plugin Architecture**: Clean plugin interface that works with any ElizaOS agent
- 🌐 **OpenChat Native**: Built using the official OpenChat bot framework
- 🔒 **Secure**: Uses Internet Computer authentication and security
- ⚡ **Fast**: Optimized message processing and response handling
- 📝 **TypeScript**: Full TypeScript support with comprehensive types
- 🛠️ **Configurable**: Flexible configuration options via environment variables

## Installation

```bash
npm install @elizaos/openchat-plugin
```

Or with yarn:

```bash
yarn add @elizaos/openchat-plugin
```

## Quick Start

### 1. Environment Setup

Create a `.env` file in your project root with the following variables:

```env
# Required OpenChat Configuration
OC_PUBLIC=your_openchat_public_key
IC_HOST=https://icp-api.io
IDENTITY_PRIVATE=your_identity_private_key
STORAGE_INDEX_CANISTER=your_storage_index_canister_id

# Optional Configuration
PORT=3000
NODE_ENV=development
```

### 2. Basic Usage

```typescript
import { quickStart } from '@elizaos/openchat-plugin';
import { YourElizaAgent } from './your-agent';

// Create your ElizaOS agent
const agent = new YourElizaAgent();

// Start the OpenChat plugin
quickStart(agent, 3000);
```

### 3. Advanced Usage

```typescript
import { initializePlugin, createApp } from '@elizaos/openchat-plugin';
import { YourElizaAgent } from './your-agent';

// Create your ElizaOS agent
const agent = new YourElizaAgent();

// Initialize the plugin
const plugin = initializePlugin(agent);

// Start the server
const app = plugin.app;
app.listen(3000, () => {
    console.log('ElizaOS OpenChat Plugin is running on port 3000');
});
```

## Configuration

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `OC_PUBLIC` | OpenChat public key | `your_openchat_public_key` |
| `IC_HOST` | Internet Computer host URL | `https://icp-api.io` |
| `IDENTITY_PRIVATE` | Private identity key for authentication | `your_identity_private_key` |
| `STORAGE_INDEX_CANISTER` | Storage index canister ID | `your_storage_index_canister_id` |

### Optional Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `NODE_ENV` | Environment mode | `development` |

## Agent Interface

Your ElizaOS agent should implement the `ElizaAgent` interface:

```typescript
interface ElizaAgent {
    processMessage(message: string, context?: MessageContext): Promise<string>;
    getInfo(): AgentInfo;
}
```

### Example Agent Implementation

```typescript
import { ElizaAgent, MessageContext, AgentInfo } from '@elizaos/openchat-plugin';

export class MyElizaAgent implements ElizaAgent {
    async processMessage(message: string, context?: MessageContext): Promise<string> {
        // Your agent logic here
        return `Echo: ${message}`;
    }

    getInfo(): AgentInfo {
        return {
            name: "My ElizaOS Agent",
            description: "A custom ElizaOS agent for OpenChat",
            version: "1.0.0",
            capabilities: ["conversation", "text-processing"]
        };
    }
}
```

## OpenChat Bot Registration

### 1. Deploy Your Bot

Deploy your bot to a server or cloud platform:

```bash
npm run build
npm start
```

### 2. Register with OpenChat

1. Go to your OpenChat group/channel
2. Use the `/register_bot` command
3. Provide your bot's URL: `https://your-domain.com/bot_definition`
4. Follow the registration prompts

### 3. Add Bot to Group

1. In your OpenChat group, go to members
2. Select "Add bots"
3. Choose your registered bot
4. The bot is now active in your group!

## API Endpoints

The plugin exposes several endpoints:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/bot_definition` | GET | Bot schema for OpenChat registration |
| `/execute_command` | POST | Handle bot commands from OpenChat |
| `/notify` | POST | Receive notifications from OpenChat |
| `/health` | GET | Health check endpoint |
| `/status` | GET | Plugin status and configuration |

## Available Commands

Once registered, users can interact with your bot using these commands:

- `/chat <message>` - Chat with the ElizaOS agent
- `/ask <question>` - Ask the agent a question
- `/info` - Get information about the agent

## Development

### Local Development

1. Clone the repository
2. Install dependencies: `npm install`
3. Set up your `.env` file
4. Run in development mode: `npm run dev`

### Building

```bash
npm run build
```

### Testing

```bash
npm test
```

## Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   OpenChat      │    │  ElizaOS         │    │  Your ElizaOS   │
│   Platform      │◄──►│  OpenChat        │◄──►│  Agent          │
│                 │    │  Plugin          │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

The plugin acts as a bridge between OpenChat and your ElizaOS agent:

1. **OpenChat** sends messages/commands to the plugin
2. **Plugin** processes the request and forwards it to your agent
3. **Agent** processes the message and returns a response
4. **Plugin** sends the response back to OpenChat

## Troubleshooting

### Common Issues

1. **"Bot client not initialised"**
   - Check that all required environment variables are set
   - Verify your OpenChat credentials are correct

2. **"Authentication failed"**
   - Ensure your `IDENTITY_PRIVATE` key is valid
   - Check that your `OC_PUBLIC` key matches your identity

3. **"Cannot connect to IC_HOST"**
   - Verify the `IC_HOST` URL is correct and accessible
   - Check your network connection

### Debug Mode

Set `NODE_ENV=development` for detailed logging:

```env
NODE_ENV=development
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

- 📚 [Documentation](https://github.com/elizaos/openchat-plugin/docs)
- 🐛 [Issues](https://github.com/elizaos/openchat-plugin/issues)
- 💬 [Discussions](https://github.com/elizaos/openchat-plugin/discussions)

## Related Projects

- [OpenChat](https://oc.app/) - Decentralized chat platform
- [ElizaOS](https://github.com/elizaos/eliza) - AI agent framework
- [Internet Computer](https://internetcomputer.org/) - Blockchain platform

---

Made with ❤️ by the ElizaOS Community