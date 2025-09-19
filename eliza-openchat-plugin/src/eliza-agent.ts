import { ElizaAgent, MessageContext, AgentInfo, MessageProcessingResult } from "./types";

/**
 * Default ElizaOS agent implementation
 * This is a placeholder that developers should replace with their actual ElizaOS agent
 */
export class DefaultElizaAgent implements ElizaAgent {
    private name: string;
    private description: string;
    private version: string;
    private capabilities: string[];

    constructor(
        name: string = "ElizaOS Agent",
        description: string = "Default ElizaOS agent for OpenChat integration",
        version: string = "1.0.0",
        capabilities: string[] = ["text-processing", "conversation"]
    ) {
        this.name = name;
        this.description = description;
        this.version = version;
        this.capabilities = capabilities;
    }

    /**
     * Process a message and generate a response
     * This is where the actual ElizaOS agent logic should be implemented
     */
    async processMessage(message: string, context?: MessageContext): Promise<string> {
        try {
            // This is a placeholder implementation
            // Developers should replace this with actual ElizaOS agent processing
            console.log(`Processing message: "${message}"`);
            console.log(`Context:`, context);

            // Simple echo response for demonstration
            // In a real implementation, this would call the ElizaOS agent
            const response = this.generateResponse(message, context);
            
            console.log(`Generated response: "${response}"`);
            return response;
        } catch (error) {
            console.error("Error processing message:", error);
            return "I apologize, but I encountered an error processing your message. Please try again.";
        }
    }

    /**
     * Get agent information
     */
    getInfo(): AgentInfo {
        return {
            name: this.name,
            description: this.description,
            version: this.version,
            capabilities: [...this.capabilities]
        };
    }


    /**
     * Generate a response based on the message and context
     * This is a simple placeholder - replace with actual ElizaOS logic
     */
    private generateResponse(message: string, context?: MessageContext): string {
        const lowerMessage = message.toLowerCase();

        // Simple response patterns for demonstration
        if (lowerMessage.includes("hello") || lowerMessage.includes("hi")) {
            return `Hello! I'm ${this.name}. How can I help you today?`;
        }

        if (lowerMessage.includes("help")) {
            return `I'm an ElizaOS agent running on OpenChat. I can help with conversations and text processing. My capabilities include: ${this.capabilities.join(", ")}.`;
        }

        if (lowerMessage.includes("who are you") || lowerMessage.includes("what are you")) {
            return `I'm ${this.name}, ${this.description}. Version ${this.version}.`;
        }

        if (lowerMessage.includes("capabilities") || lowerMessage.includes("what can you do")) {
            return `My capabilities include: ${this.capabilities.join(", ")}. How can I assist you?`;
        }

        // Default response
        return `I received your message: "${message}". I'm a demonstration ElizaOS agent. In a real implementation, I would process this through the ElizaOS framework and provide a more intelligent response.`;
    }

    /**
     * Update agent configuration
     */
    updateConfig(config: Partial<AgentInfo>): void {
        if (config.name) this.name = config.name;
        if (config.description) this.description = config.description;
        if (config.version) this.version = config.version;
        if (config.capabilities) this.capabilities = [...config.capabilities];
    }
}

/**
 * Agent registry to manage multiple agents
 */
export class AgentRegistry {
    private agents: Map<string, ElizaAgent> = new Map();
    private defaultAgent: ElizaAgent;

    constructor(defaultAgent?: ElizaAgent) {
        this.defaultAgent = defaultAgent || new DefaultElizaAgent();
    }

    /**
     * Register an agent with a specific ID
     */
    registerAgent(id: string, agent: ElizaAgent): void {
        this.agents.set(id, agent);
    }

    /**
     * Get an agent by ID, or return the default agent
     */
    getAgent(id?: string): ElizaAgent {
        if (id && this.agents.has(id)) {
            return this.agents.get(id)!;
        }
        return this.defaultAgent;
    }

    /**
     * List all registered agents
     */
    listAgents(): Array<{ id: string; info: AgentInfo }> {
        const result: Array<{ id: string; info: AgentInfo }> = [];
        
        for (const [id, agent] of this.agents.entries()) {
            result.push({ id, info: agent.getInfo() });
        }
        
        return result;
    }

    /**
     * Set the default agent
     */
    setDefaultAgent(agent: ElizaAgent): void {
        this.defaultAgent = agent;
    }
}

/**
 * Global agent registry instance
 */
export const globalAgentRegistry = new AgentRegistry();