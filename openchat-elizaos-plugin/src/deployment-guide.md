# OpenChat ElizaOS Plugin Deployment Guide

This guide walks you through deploying an ElizaOS agent with OpenChat integration.

## Prerequisites

- Node.js 18+ installed
- OpenChat account with bot development access
- Internet Computer (IC) development environment
- DFX (Dfinity SDK) installed
- ElizaOS core framework

## Step 1: Set Up OpenChat Development Environment

### 1.1 Clone OpenChat Repositories

```bash
# Create a directory for OpenChat development
mkdir openchat-development
cd openchat-development

# Clone the main OpenChat repository
git clone https://github.com/open-chat-labs/open-chat.git

# Clone the OpenChat bots repository
git clone https://github.com/open-chat-labs/open-chat-bots.git
```

### 1.2 Install Prerequisites

```bash
# Install DFX (if not already installed)
sh -ci "$(curl -fsSL https://internetcomputer.org/install.sh)"

# Install Rust (if not already installed)
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Install Node.js dependencies
cd open-chat
npm install

cd ../open-chat-bots
npm install
```

### 1.3 Deploy OpenChat Locally

```bash
cd open-chat
# Follow the README instructions to deploy OpenChat locally
# This typically involves running DFX commands
```

## Step 2: Set Up ElizaOS Agent

### 2.1 Create ElizaOS Project

```bash
# Create a new ElizaOS project
npx create-elizaos my-openchat-agent
cd my-openchat-agent

# Install dependencies
npm install
```

### 2.2 Install OpenChat Plugin

```bash
# Install the OpenChat plugin
npm install @elizaos/plugin-openchat

# Or if developing locally
npm install /path/to/openchat-elizaos-plugin
```

### 2.3 Configure Character

Create a character configuration file:

```typescript
// src/character.ts
import { openChatPlugin } from '@elizaos/plugin-openchat';

export const character = {
  name: 'OpenChat ElizaOS Agent',
  description: 'An AI agent that operates through OpenChat',
  plugins: [
    '@elizaos/plugin-openai',
    '@elizaos/plugin-memory',
    openChatPlugin
  ],
  // ... other character configuration
};
```

## Step 3: Configure OpenChat Integration

### 3.1 Get OpenChat Credentials

1. Go to your local OpenChat instance (usually `http://localhost:5001`)
2. Create an account and log in
3. Go to your user profile
4. Navigate to "Advanced" section
5. Click "Bot client data" to get:
   - OpenChat Public Key
   - Identity Private Key
   - OpenStorage Canister ID

### 3.2 Set Environment Variables

Create a `.env` file:

```env
# OpenChat Configuration
OPENCHAT_PUBLIC_KEY=your_openchat_public_key_here
IC_HOST=https://ic0.app
IDENTITY_PRIVATE_KEY=your_identity_private_key_here
OPENSTORAGE_CANISTER_ID=your_openstorage_canister_id_here

# Bot Configuration
BOT_PORT=3000
ELIZAOS_API_URL=http://localhost:3001

# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here

# Database Configuration (if using persistent memory)
DATABASE_URL=postgresql://user:password@localhost:5432/elizaos
```

## Step 4: Deploy the Bot

### 4.1 Start ElizaOS Agent

```bash
# Start the ElizaOS agent
npm start

# The agent will start on port 3001 by default
# The OpenChat bot will start on port 3000
```

### 4.2 Register Bot in OpenChat

1. Go to your OpenChat instance
2. Create a test group
3. In the group chat, type: `/register_bot`
4. Provide the following information:
   - **Bot Name**: ElizaOS Bot
   - **Principal**: Your bot's principal ID
   - **Endpoint**: `http://localhost:3000`

### 4.3 Add Bot to Group

1. Open the group members panel
2. Click on "Add bots" tab
3. Select your registered bot
4. Install the bot

## Step 5: Test the Integration

### 5.1 Basic Testing

1. Send a message to the bot in the group chat
2. The bot should respond using ElizaOS
3. Test various commands and interactions

### 5.2 Advanced Testing

Test the following features:
- Message processing
- Memory persistence
- Command handling
- Error handling
- Typing indicators

## Step 6: Production Deployment

### 6.1 Server Setup

For production deployment:

1. Set up a server with Node.js 18+
2. Install PM2 for process management:
   ```bash
   npm install -g pm2
   ```

3. Create a PM2 ecosystem file:
   ```javascript
   // ecosystem.config.js
   module.exports = {
     apps: [{
       name: 'elizaos-openchat-agent',
       script: 'dist/index.js',
       instances: 1,
       exec_mode: 'cluster',
       env: {
         NODE_ENV: 'production',
         PORT: 3001
       }
     }]
   };
   ```

### 6.2 Deploy to Internet Computer

1. Build the project:
   ```bash
   npm run build
   ```

2. Deploy using PM2:
   ```bash
   pm2 start ecosystem.config.js
   ```

3. Update OpenChat bot registration with your production URL

### 6.3 Monitoring

Set up monitoring for:
- Bot server health
- ElizaOS agent status
- Memory usage
- Error rates

## Troubleshooting

### Common Issues

1. **JWT Authentication Errors**
   - Verify OpenChat credentials are correct
   - Check that the bot server is accessible

2. **Connection Issues**
   - Ensure ports 3000 and 3001 are open
   - Check firewall settings

3. **Memory Issues**
   - Verify database connection
   - Check memory configuration

### Debug Mode

Enable debug logging:

```env
DEBUG=elizaos:*,openchat-plugin:*
LOG_LEVEL=debug
```

### Health Checks

Monitor these endpoints:
- `GET /health` - Bot server health
- `GET /openchat/status` - OpenChat integration status
- `GET /api/status` - ElizaOS agent status

## Security Considerations

1. **API Keys**: Store securely, never commit to version control
2. **JWT Tokens**: Validate properly, implement rate limiting
3. **Network Security**: Use HTTPS in production
4. **Access Control**: Implement proper authentication

## Scaling

For high-traffic scenarios:

1. **Horizontal Scaling**: Deploy multiple bot instances
2. **Load Balancing**: Use a load balancer for bot servers
3. **Database Optimization**: Optimize memory storage
4. **Caching**: Implement response caching

## Maintenance

Regular maintenance tasks:

1. **Updates**: Keep dependencies updated
2. **Monitoring**: Monitor performance and errors
3. **Backups**: Regular database backups
4. **Logs**: Rotate and analyze logs

## Support

For issues and questions:

1. Check the ElizaOS documentation
2. Review OpenChat bot SDK documentation
3. Open issues on GitHub repositories
4. Join community Discord channels