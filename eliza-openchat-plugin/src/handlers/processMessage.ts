import { Request, Response } from "express";
import { WithBotClient, MessageContext } from "../types";
import { globalAgentRegistry } from "../eliza-agent";
import { hasBotClient } from "../middleware/botclient";

/**
 * Process a message through the ElizaOS agent and send response back to OpenChat
 */
export default async function processMessage(req: Request, res: Response) {
    if (!hasBotClient(req)) {
        res.status(500).send("Bot client not initialised");
        return;
    }

    try {
        const client = req.botClient;
        const message = req.body as string;

        if (!message || typeof message !== 'string') {
            res.status(400).send("Invalid message format");
            return;
        }

        console.log(`Processing message: "${message}"`);

        // Create message context from the bot client information
        const context: MessageContext = {
            userId: client.initiator || "unknown",
            chatId: client.chatId?.toString() || "unknown", 
            timestamp: Date.now(),
            messageType: "text",
            isDirectMessage: false, // Determine from context if needed
            metadata: {
                commandName: client.commandName,
                messageId: client.messageId?.toString(),
                threadRootMessageId: client.threadRootMessageId
            }
        };

        // Get the appropriate agent (could be extended to support multiple agents)
        const agent = globalAgentRegistry.getAgent();

        // Process the message through the ElizaOS agent
        const response = await agent.processMessage(message, context);

        // Create text message and send response back through OpenChat
        const textMessage = await client.createTextMessage(response);
        await client.sendMessage(textMessage);

        console.log(`Response sent: "${response}"`);

        // Return success response
        res.status(200).json({
            success: true,
            message: "Message processed and response sent",
            response: response
        });

    } catch (error) {
        console.error("Error processing message:", error);
        
        // Try to send an error message to the user
        try {
            const client = req.botClient;
            const errorMessage = await client.createTextMessage(
                "I apologize, but I encountered an error processing your message. Please try again later."
            );
            await client.sendMessage(errorMessage);
        } catch (sendError) {
            console.error("Error sending error message:", sendError);
        }

        res.status(500).json({
            success: false,
            error: error instanceof Error ? error.message : "Unknown error occurred"
        });
    }
}