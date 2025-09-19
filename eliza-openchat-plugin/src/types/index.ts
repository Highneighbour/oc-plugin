import { BotClient, MessageEvent, TextContent, ImageContent } from "@open-ic/openchat-botclient-ts";
import { Request } from "express";

/**
 * Extended Express Request with OpenChat BotClient
 */
export interface WithBotClient extends Request {
    botClient: BotClient;
}

/**
 * OpenChat plugin configuration
 */
export interface OpenChatConfig {
    /** OpenChat public key */
    openchatPublicKey: string;
    /** Internet Computer host URL */
    icHost: string;
    /** Private identity key for authentication */
    identityPrivateKey: string;
    /** Storage index canister ID */
    openStorageCanisterId: string;
    /** Optional port for the server (defaults to 3000) */
    port?: number;
    /** Optional rate limiting configuration */
    rateLimit?: {
        windowMs: number;
        max: number;
    };
}

/**
 * ElizaOS agent interface for processing messages
 */
export interface ElizaAgent {
    /**
     * Process a message and generate a response
     * @param message The incoming message content
     * @param context Additional context about the message
     * @returns Promise resolving to the agent's response
     */
    processMessage(message: string, context?: MessageContext): Promise<string>;
    
    /**
     * Get agent information
     */
    getInfo(): AgentInfo;
}

/**
 * Message context for ElizaOS agent processing
 */
export interface MessageContext {
    /** User ID who sent the message */
    userId: string;
    /** Chat/Channel ID where the message was sent */
    chatId: string;
    /** Message timestamp */
    timestamp: number;
    /** Message type */
    messageType: 'text' | 'image' | 'other';
    /** Whether this is a direct message */
    isDirectMessage: boolean;
    /** Additional metadata */
    metadata?: Record<string, any>;
}

/**
 * Agent information
 */
export interface AgentInfo {
    name: string;
    description: string;
    version: string;
    capabilities: string[];
}

/**
 * OpenChat message types that can be moderated
 */
export type ModeratableContent = MessageEvent<TextContent> | MessageEvent<ImageContent>;

/**
 * Plugin command definition
 */
export interface PluginCommand {
    name: string;
    description: string;
    handler: string;
    parameters?: CommandParameter[];
    permissions?: string[];
}

/**
 * Command parameter definition
 */
export interface CommandParameter {
    name: string;
    description: string;
    required: boolean;
    type: 'string' | 'number' | 'boolean';
    minLength?: number;
    maxLength?: number;
    multiLine?: boolean;
    choices?: string[];
    placeholder?: string;
}

/**
 * Plugin response types
 */
export interface PluginResponse {
    success: boolean;
    message?: string;
    data?: any;
    error?: string;
}

/**
 * Environment variables interface
 */
export interface OpenChatEnvVars {
    OC_PUBLIC: string;
    IC_HOST: string;
    IDENTITY_PRIVATE: string;
    STORAGE_INDEX_CANISTER: string;
    PORT?: string;
    NODE_ENV?: string;
}

/**
 * Plugin initialization options
 */
export interface PluginInitOptions {
    agent: ElizaAgent;
    config: OpenChatConfig;
    commands?: PluginCommand[];
}

/**
 * Message processing result
 */
export interface MessageProcessingResult {
    response: string;
    shouldReply: boolean;
    metadata?: Record<string, any>;
}