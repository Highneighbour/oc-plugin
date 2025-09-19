import { Request, Response } from "express";
import { WithBotClient } from "../types";
import { globalAgentRegistry } from "../eliza-agent";
import { hasBotClient } from "../middleware/botclient";

/**
 * Get information about the ElizaOS agent and send it back to OpenChat
 */
export default async function getAgentInfo(req: Request, res: Response) {
    if (!hasBotClient(req)) {
        res.status(500).send("Bot client not initialised");
        return;
    }

    try {
        const client = req.botClient;

        // Get the appropriate agent
        const agent = globalAgentRegistry.getAgent();
        const agentInfo = agent.getInfo();

        // Format the information message
        const infoMessage = `
**${agentInfo.name}** (v${agentInfo.version})

${agentInfo.description}

**Capabilities:**
${agentInfo.capabilities.map(cap => `• ${cap}`).join('\n')}

**Plugin:** ElizaOS OpenChat Integration
**Status:** Active and ready to help!
        `.trim();

        console.log(`Sending agent info for: ${agentInfo.name}`);

        // Send the information back through OpenChat
        const textMessage = await client.createTextMessage(infoMessage);
        await client.sendMessage(textMessage);

        // Return success response
        res.status(200).json({
            success: true,
            message: "Agent information sent",
            data: agentInfo
        });

    } catch (error) {
        console.error("Error getting agent info:", error);
        
        // Try to send an error message to the user
        try {
            const client = req.botClient;
            const errorMessage = await client.createTextMessage(
                "I apologize, but I encountered an error retrieving my information. Please try again later."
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