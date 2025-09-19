import { openChatPlugin } from './plugin';
import { improvedOpenChatPlugin } from './improved-plugin';

// Export original implementation
export { openChatPlugin } from './plugin';
export { OpenChatService } from './service';
export { openChatActions } from './actions';
export { openChatProviders } from './providers';

// Export improved implementation (following real OpenChat patterns)
export { improvedOpenChatPlugin } from './improved-plugin';
export { ImprovedOpenChatService } from './improved-service';
export { improvedOpenChatActions } from './improved-actions';

// Export types
export * from './types';

// Export the improved version as default (recommended)
export default improvedOpenChatPlugin;
