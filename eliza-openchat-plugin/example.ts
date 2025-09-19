/**
 * Example usage of the ElizaOS OpenChat Plugin
 * This demonstrates how to integrate your ElizaOS agent with OpenChat
 */

import { 
    ElizaAgent, 
    MessageContext, 
    AgentInfo, 
    quickStart,
    initializePlugin 
} from './src/index';

/**
 * Example ElizaOS Agent Implementation
 * Replace this with your actual ElizaOS agent
 */
class ExampleElizaAgent implements ElizaAgent {
    private responses = [
        "That's interesting! Tell me more.",
        "I understand. How does that make you feel?",
        "Can you elaborate on that?",
        "What do you think about that?",
        "That's a fascinating perspective.",
        "How would you approach this situation?",
        "What are your thoughts on this matter?",
        "I see. What led you to that conclusion?"
    ];

    async processMessage(message: string, context?: MessageContext): Promise<string> {
        console.log(`Processing message from user ${context?.userId}: "${message}"`);
        
        // Simulate some processing time
        await new Promise(resolve => setTimeout(resolve, 500));

        // Simple response logic for demonstration
        const lowerMessage = message.toLowerCase();

        if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
            return "Hello! I'm your ElizaOS agent running on OpenChat. How can I help you today?";
        }

        if (lowerMessage.includes('help')) {
            return "I'm here to chat and help you explore your thoughts. Just talk to me about anything that's on your mind!";
        }

        if (lowerMessage.includes('goodbye') || lowerMessage.includes('bye')) {
            return "Goodbye! It was nice talking with you. Feel free to come back anytime.";
        }

        // Random response for other messages
        const randomResponse = this.responses[Math.floor(Math.random() * this.responses.length)];
        return randomResponse;
    }

    getInfo(): AgentInfo {
        return {
            name: "Example ElizaOS Agent",
            description: "A demonstration ElizaOS agent for OpenChat integration",
            version: "1.0.0",
            capabilities: [
                "conversation",
                "active-listening", 
                "question-asking",
                "empathetic-responses"
            ]
        };
    }
}

/**
 * Quick Start Example
 * This is the simplest way to get started
 */
async function quickStartExample() {
    console.log("🚀 Starting ElizaOS OpenChat Plugin with Quick Start...");
    
    const agent = new ExampleElizaAgent();
    
    try {
        await quickStart(agent, 3000);
        console.log("✅ Plugin started successfully!");
        console.log("📋 Bot definition available at: http://localhost:3000/bot_definition");
        console.log("💬 Ready to receive OpenChat messages!");
    } catch (error) {
        console.error("❌ Failed to start plugin:", error);
    }
}

/**
 * Advanced Usage Example
 * This gives you more control over the setup
 */
async function advancedExample() {
    console.log("🔧 Starting ElizaOS OpenChat Plugin with Advanced Setup...");
    
    const agent = new ExampleElizaAgent();
    
    try {
        // Initialize the plugin
        const plugin = initializePlugin(agent);
        
        // Access the Express app for custom configuration
        const app = plugin.app;
        
        // Add custom middleware or routes if needed
        app.get('/custom-endpoint', (req, res) => {
            res.json({ 
                message: "This is a custom endpoint",
                agent: plugin.agent.getInfo()
            });
        });

        // Start the server
        const PORT = process.env.PORT || 3000;
        app.listen(PORT, () => {
            console.log(`✅ Advanced setup completed!`);
            console.log(`🌐 Server running on port ${PORT}`);
            console.log(`📋 Bot definition: http://localhost:${PORT}/bot_definition`);
            console.log(`🔧 Custom endpoint: http://localhost:${PORT}/custom-endpoint`);
            console.log(`📊 Status: http://localhost:${PORT}/status`);
        });
        
    } catch (error) {
        console.error("❌ Failed to start advanced setup:", error);
    }
}

/**
 * Choose which example to run based on command line argument
 */
const mode = process.argv[2] || 'quick';

if (mode === 'advanced') {
    advancedExample();
} else {
    quickStartExample();
}

// Export the example agent for testing
export { ExampleElizaAgent };