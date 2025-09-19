import { Request, Response } from "express";
import { MessageEvent, TextContent, ImageContent } from "@open-ic/openchat-botclient-ts";
import { ModeratableContent, MessageContext } from "../types";
import { globalAgentRegistry } from "../eliza-agent";

/**
 * Handle notifications from OpenChat
 * This endpoint receives notifications about messages, reactions, and other events
 */
export async function notify(req: Request, res: Response) {
    try {
        console.log("Received notification from OpenChat");

        // Parse the notification data (MessagePack format)
        const notificationData = req.body;
        
        if (!notificationData) {
            res.status(400).send("Invalid notification data");
            return;
        }

        // Process the notification
        // Note: The actual parsing depends on the OpenChat notification format
        // This is a placeholder implementation
        await processNotification(notificationData);

        res.status(200).send("Notification processed");

    } catch (error) {
        console.error("Error processing notification:", error);
        res.status(500).send("Error processing notification");
    }
}

/**
 * Process different types of notifications
 */
async function processNotification(data: any): Promise<void> {
    try {
        // This is a placeholder - actual implementation would depend on
        // the specific notification format from OpenChat
        console.log("Processing notification data:", data);

        // Example: Handle message notifications
        if (isMessageNotification(data)) {
            await handleMessageNotification(data);
        }

        // Example: Handle reaction notifications  
        if (isReactionNotification(data)) {
            await handleReactionNotification(data);
        }

        // Add more notification types as needed

    } catch (error) {
        console.error("Error in processNotification:", error);
    }
}

/**
 * Handle incoming message notifications
 */
async function handleMessageNotification(messageEvent: MessageEvent<TextContent | ImageContent>): Promise<void> {
    try {
        console.log("Handling message notification");

        // Extract message content
        let messageText = "";
        if (messageEvent.content.kind === "text_content") {
            messageText = messageEvent.content.text;
        } else if (messageEvent.content.kind === "image_content") {
            messageText = messageEvent.content.caption || "[Image]";
        }

        // Create message context
        const context: MessageContext = {
            userId: messageEvent.sender.toString(),
            chatId: "notification", // Placeholder - actual chat ID would come from notification
            timestamp: Date.now(),
            messageType: messageEvent.content.kind === "text_content" ? "text" : "image",
            isDirectMessage: false, // This would need to be determined from the notification
            metadata: {
                messageId: messageEvent.messageId?.toString()
            }
        };

        // Get the agent and process the message
        const agent = globalAgentRegistry.getAgent();
        const response = await agent.processMessage(messageText, context);

        // Note: To reply, we would need a way to send messages back
        // This might require additional setup with the OpenChat client
        console.log("Would reply with:", response);

    } catch (error) {
        console.error("Error handling message notification:", error);
    }
}

/**
 * Handle reaction notifications
 */
async function handleReactionNotification(data: any): Promise<void> {
    try {
        console.log("Handling reaction notification:", data);
        // Process reaction events if needed
    } catch (error) {
        console.error("Error handling reaction notification:", error);
    }
}

/**
 * Type guards for different notification types
 */
function isMessageNotification(data: any): data is MessageEvent<TextContent | ImageContent> {
    return data && data.content && (
        data.content.kind === "text_content" || 
        data.content.kind === "image_content"
    );
}

function isReactionNotification(data: any): boolean {
    // Implement based on OpenChat reaction notification structure
    return data && data.type === "reaction";
}

export default notify;