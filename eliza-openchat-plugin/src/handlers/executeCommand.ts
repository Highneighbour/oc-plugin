import { commandNotFound } from "@open-ic/openchat-botclient-ts";
import { Request, Response } from "express";
import { WithBotClient } from "../types";
import { hasBotClient } from "../middleware/botclient";
import processMessage from "./processMessage";
import getAgentInfo from "./getAgentInfo";

/**
 * Main command execution handler
 * Routes commands to appropriate handlers based on command name
 */
export default function executeCommand(req: Request, res: Response) {
    if (!hasBotClient(req)) {
        res.status(500).send("Bot client not initialised");
        return;
    }

    const client = req.botClient;
    const commandName = client.commandName;

    console.log(`Executing command: ${commandName}`);

    switch (commandName) {
        case "chat":
        case "message":
        case "ask":
            return processMessage(req, res);
            
        case "info":
        case "about":
            return getAgentInfo(req, res);

        default:
            console.log(`Unknown command: ${commandName}`);
            res.status(400).send(commandNotFound());
    }
}