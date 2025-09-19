import { BotDefinition, Permissions } from "@open-ic/openchat-botclient-ts";
import { Request, Response } from "express";
import { globalAgentRegistry } from "../eliza-agent";

/**
 * Empty permissions template
 */
const emptyPermissions = {
    chat: [],
    community: [],
    message: [],
};

/**
 * Get the bot definition schema for OpenChat registration
 */
function getBotDefinition(): BotDefinition {
    const agent = globalAgentRegistry.getAgent();
    const agentInfo = agent.getInfo();

    return {
        description: `${agentInfo.description} - Powered by ElizaOS`,
        
        // Autonomous configuration - allows the bot to operate independently
        autonomous_config: {
            permissions: Permissions.encodePermissions({
                ...emptyPermissions,
                message: ["Text", "Image"],
                chat: [
                    "ReactToMessages",
                    "ReadMessages", 
                    "ReadChatSummary"
                ],
            }),
        },

        // Default subscriptions - what events the bot wants to receive
        default_subscriptions: {
            community: [],
            chat: ["Message", "MessageReaction"],
        },

        // Available commands that users can execute
        commands: [
            {
                name: "chat",
                default_role: "Participant",
                description: "Chat with the ElizaOS agent",
                permissions: Permissions.encodePermissions({
                    ...emptyPermissions,
                    message: ["Text"],
                    chat: ["ReadChatSummary"],
                }),
                direct_messages: true,
                params: [
                    {
                        name: "message",
                        required: true,
                        description: "Your message to the agent",
                        placeholder: "Hello! How can you help me?",
                        param_type: {
                            StringParam: {
                                min_length: 1,
                                max_length: 2000,
                                choices: [],
                                multi_line: true,
                            },
                        },
                    },
                ],
            },
            {
                name: "ask",
                default_role: "Participant", 
                description: "Ask the ElizaOS agent a question",
                permissions: Permissions.encodePermissions({
                    ...emptyPermissions,
                    message: ["Text"],
                    chat: ["ReadChatSummary"],
                }),
                direct_messages: true,
                params: [
                    {
                        name: "question",
                        required: true,
                        description: "Your question for the agent",
                        placeholder: "What can you help me with?",
                        param_type: {
                            StringParam: {
                                min_length: 1,
                                max_length: 1000,
                                choices: [],
                                multi_line: true,
                            },
                        },
                    },
                ],
            },
            {
                name: "info",
                default_role: "Participant",
                description: "Get information about the ElizaOS agent",
                permissions: Permissions.encodePermissions({
                    ...emptyPermissions,
                    message: ["Text"],
                    chat: [],
                }),
                direct_messages: true,
                params: [],
            },
        ],
    };
}

/**
 * Schema endpoint handler - returns the bot definition
 */
export default function schema(_: Request, res: Response) {
    try {
        const botDefinition = getBotDefinition();
        console.log("Serving bot schema definition");
        res.status(200).json(botDefinition);
    } catch (error) {
        console.error("Error generating bot schema:", error);
        res.status(500).json({
            error: "Failed to generate bot schema"
        });
    }
}

/**
 * Get bot definition programmatically
 */
export function getBotSchema(): BotDefinition {
    return getBotDefinition();
}