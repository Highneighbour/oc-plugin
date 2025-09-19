# OpenChat Plugin Development Prompt for Cursor Agent

## Project Overview
You need to create an ElizaOS plugin that enables bidirectional message exchange between OpenChat and ElizaOS through an OpenChat bot. This plugin will act as a bridge, receiving messages from OpenChat and forwarding them to ElizaOS, then sending ElizaOS responses back to OpenChat.

## Current Repository Structure
You are working in `/workspace/plugin-openchat/` which contains:
- A basic ElizaOS plugin template with TypeScript
- Package.json with ElizaOS dependencies (@elizaos/core v1.5.8)
- Plugin structure with actions, services, providers, routes, and events
- Test framework with Bun test runner

## Key Requirements

### 1. OpenChat Bot Integration
- **Repository Reference**: https://github.com/open-chat-labs/open-chat-bots/tree/main/ts
- **Connection Method**: The plugin must establish a WebSocket connection to OpenChat
- **Message Format**: Handle OpenChat's message format and convert to ElizaOS format
- **Authentication**: Implement proper API key authentication for OpenChat

### 2. ElizaOS Plugin Architecture
- **Documentation**: https://docs.elizaos.ai/
- **Plugin Interface**: Must implement the standard ElizaOS Plugin interface
- **Event Handling**: Use ElizaOS event system for message processing
- **Service Management**: Create a service to manage OpenChat connection lifecycle

### 3. Message Flow
```
OpenChat User → OpenChat Bot → Your Plugin → ElizaOS → Your Plugin → OpenChat Bot → OpenChat User
```

## Implementation Tasks

### Phase 1: Plugin Structure Setup
1. **Update package.json**:
   - Add OpenChat-specific dependencies (WebSocket client, HTTP client)
   - Update plugin metadata and configuration
   - Add environment variable schemas for OpenChat API keys

2. **Create Configuration Schema**:
   ```typescript
   const configSchema = z.object({
     OPENCHAT_API_KEY: z.string().min(1, 'OpenChat API key is required'),
     OPENCHAT_BOT_ID: z.string().min(1, 'OpenChat Bot ID is required'),
     OPENCHAT_WEBSOCKET_URL: z.string().url('Valid WebSocket URL required'),
     OPENCHAT_API_BASE_URL: z.string().url('Valid API base URL required'),
   });
   ```

### Phase 2: OpenChat Service Implementation
Create `OpenChatService` class that extends ElizaOS Service:

```typescript
export class OpenChatService extends Service {
  static serviceType = 'openchat';
  private ws: WebSocket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  // Required methods:
  // - start(): Initialize WebSocket connection
  // - stop(): Clean up connection
  // - handleIncomingMessage(): Process messages from OpenChat
  // - sendMessageToOpenChat(): Send responses to OpenChat
  // - handleReconnection(): Manage connection recovery
}
```

### Phase 3: Message Handling Actions
Create actions for different message types:

1. **OPENCHAT_MESSAGE_RECEIVED Action**:
   - Validates incoming OpenChat messages
   - Converts OpenChat format to ElizaOS Memory format
   - Triggers ElizaOS message processing

2. **OPENCHAT_SEND_MESSAGE Action**:
   - Sends ElizaOS responses back to OpenChat
   - Handles message formatting and delivery
   - Manages delivery status and errors

### Phase 4: Event Handlers
Implement ElizaOS event handlers:

```typescript
events: {
  [EventType.MESSAGE_RECEIVED]: [
    async (params: MessagePayload) => {
      // Process incoming messages from OpenChat
      // Forward to ElizaOS processing
    }
  ],
  [EventType.MESSAGE_SENT]: [
    async (params: MessagePayload) => {
      // Send ElizaOS responses to OpenChat
    }
  ],
  [EventType.WORLD_CONNECTED]: [
    async (params: WorldPayload) => {
      // Initialize OpenChat connection when world connects
    }
  ]
}
```

### Phase 5: API Routes
Create HTTP endpoints for:
- `/api/openchat/status` - Connection status
- `/api/openchat/send` - Manual message sending
- `/api/openchat/config` - Configuration management

### Phase 6: Error Handling & Resilience
- WebSocket reconnection logic
- Message retry mechanisms
- Rate limiting for API calls
- Comprehensive error logging
- Graceful degradation when OpenChat is unavailable

## Technical Specifications

### OpenChat Integration Details
- **WebSocket Connection**: Real-time bidirectional communication
- **Message Format**: JSON-based message structure
- **Authentication**: Bearer token authentication
- **Rate Limits**: Implement proper rate limiting
- **Error Codes**: Handle OpenChat-specific error responses

### ElizaOS Integration Details
- **Memory Format**: Convert OpenChat messages to ElizaOS Memory objects
- **Content Structure**: Map OpenChat content to ElizaOS Content interface
- **User Mapping**: Maintain user identity mapping between platforms
- **State Management**: Persist connection state and user sessions

### Message Format Conversion
```typescript
// OpenChat Message → ElizaOS Memory
interface OpenChatMessage {
  id: string;
  content: string;
  userId: string;
  timestamp: number;
  channelId: string;
}

// Convert to ElizaOS Memory format
const convertToElizaMemory = (openChatMsg: OpenChatMessage): Memory => {
  return {
    id: createUUID(),
    userId: openChatMsg.userId,
    agentId: runtime.agentId,
    roomId: openChatMsg.channelId,
    content: {
      text: openChatMsg.content,
      source: 'openchat'
    },
    createdAt: new Date(openChatMsg.timestamp)
  };
};
```

## Testing Requirements

### Unit Tests
- Service initialization and cleanup
- Message format conversion
- Error handling scenarios
- Configuration validation

### Integration Tests
- WebSocket connection lifecycle
- Message round-trip testing
- Reconnection behavior
- API endpoint functionality

### E2E Tests
- Complete message flow from OpenChat to ElizaOS and back
- Multiple user scenarios
- Connection failure and recovery
- Performance under load

## Environment Variables Required
```bash
OPENCHAT_API_KEY=your_openchat_api_key
OPENCHAT_BOT_ID=your_bot_id
OPENCHAT_WEBSOCKET_URL=wss://api.openchat.com/ws
OPENCHAT_API_BASE_URL=https://api.openchat.com/v1
```

## Dependencies to Add
```json
{
  "ws": "^8.14.2",
  "axios": "^1.6.0",
  "@types/ws": "^8.5.10"
}
```

## Success Criteria
1. ✅ Plugin successfully connects to OpenChat WebSocket
2. ✅ Messages from OpenChat are received and processed by ElizaOS
3. ✅ ElizaOS responses are sent back to OpenChat
4. ✅ Connection is resilient with automatic reconnection
5. ✅ All tests pass (unit, integration, E2E)
6. ✅ Plugin follows ElizaOS best practices
7. ✅ Comprehensive error handling and logging
8. ✅ Configuration is properly validated

## Implementation Notes
- Use the existing plugin template structure in `/workspace/plugin-openchat/`
- Follow ElizaOS plugin development patterns from the current codebase
- Implement proper TypeScript types for all OpenChat API interactions
- Use the existing test utilities and patterns
- Ensure the plugin is production-ready with proper error handling
- Document all public APIs and configuration options

## Next Steps
1. Start with Phase 1 (Plugin Structure Setup)
2. Implement the OpenChatService class
3. Create message handling actions
4. Add event handlers
5. Implement API routes
6. Add comprehensive testing
7. Test the complete message flow
8. Deploy and monitor

This plugin will enable seamless communication between OpenChat users and ElizaOS agents, creating a powerful bridge between the two platforms.