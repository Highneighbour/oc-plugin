/**
 * ElizaOS OpenChat Plugin
 * Main entry point for the plugin
 */

// Export all the main components for use by other applications
export * from "./types";
export * from "./config";
export * from "./factory";
export * from "./eliza-agent";
export * from "./handlers";
export * from "./middleware/botclient";
export { createApp } from "./app";

// Export the default app for direct use
export { default as app } from "./app";

// Plugin metadata
export const PLUGIN_INFO = {
    name: "@elizaos/openchat-plugin",
    version: "1.0.0",
    description: "ElizaOS plugin for OpenChat integration - enables ElizaOS agents to communicate through OpenChat",
    author: "ElizaOS Community",
    repository: "https://github.com/elizaos/openchat-plugin",
    keywords: ["elizaos", "openchat", "bot", "plugin", "internet-computer", "agent", "ai"]
};

/**
 * Initialize the plugin with a custom ElizaOS agent
 * @param agent The ElizaOS agent to use for message processing
 * @param config Optional configuration overrides
 */
export function initializePlugin(agent?: any, config?: any) {
    const { globalAgentRegistry } = require("./eliza-agent");
    
    if (agent) {
        globalAgentRegistry.setDefaultAgent(agent);
        console.log(`Plugin initialized with custom agent: ${agent.getInfo?.()?.name || 'Unknown'}`);
    } else {
        console.log("Plugin initialized with default agent");
    }

    if (config) {
        console.log("Plugin initialized with custom configuration");
    }

    return {
        agent: globalAgentRegistry.getAgent(),
        config: require("./config").getConfig(),
        app: require("./app").default
    };
}

/**
 * Quick start function for developers
 * Creates and starts the server with minimal configuration
 */
export async function quickStart(agent?: any, port?: number) {
    try {
        const plugin = initializePlugin(agent);
        
        const serverPort = port || process.env.PORT || 3000;
        
        plugin.app.listen(serverPort, () => {
            console.log(`🚀 ElizaOS OpenChat Plugin started on port ${serverPort}`);
            console.log(`📋 Bot definition: http://localhost:${serverPort}/bot_definition`);
            console.log(`💬 Ready to receive OpenChat messages!`);
        });

        return plugin;
    } catch (error) {
        console.error("Failed to start ElizaOS OpenChat Plugin:", error);
        throw error;
    }
}

// Default export
export default {
    ...PLUGIN_INFO,
    initializePlugin,
    quickStart
};