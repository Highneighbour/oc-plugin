/**
 * Express middleware to create an instance of the OpenChat BotClient
 * which can be used for the duration of a single request to interact with the OpenChat backend.
 */
import {
    accessTokenNotFound,
    BadRequestError,
    BotClientFactory,
} from "@open-ic/openchat-botclient-ts";
import { NextFunction, Request, Response } from "express";
import { WithBotClient } from "../types";

/**
 * Creates middleware that adds a BotClient to the request object
 * @param factory The BotClientFactory instance to use for creating clients
 * @returns Express middleware function
 */
export function createCommandChatClient(factory: BotClientFactory) {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            const token = req.headers["x-oc-jwt"];
            if (!token) {
                throw new BadRequestError(accessTokenNotFound());
            }
            
            // Create bot client from JWT token and attach to request
            (req as WithBotClient).botClient = factory.createClientFromCommandJwt(
                token as string
            );
            
            console.log("Bot client created successfully");
            next();
        } catch (err: any) {
            console.error("Error creating bot client:", err);
            
            if (err instanceof BadRequestError) {
                res.status(400).send(err.message);
            } else {
                res.status(500).send("Internal server error while creating bot client");
            }
        }
    };
}

/**
 * Middleware to create bot client for notification handling
 * @param factory The BotClientFactory instance to use for creating clients
 * @returns Express middleware function
 */
export function createNotificationClient(factory: BotClientFactory) {
    return (req: Request, res: Response, next: NextFunction): void => {
        try {
            // For notifications, we might use a different method to create the client
            // This depends on how OpenChat handles notification authentication
            const token = req.headers["x-oc-jwt"] || req.headers["authorization"];
            
            if (!token) {
                throw new BadRequestError(accessTokenNotFound());
            }
            
            // Create bot client and attach to request
            (req as WithBotClient).botClient = factory.createClientFromCommandJwt(
                token as string
            );
            
            console.log("Notification bot client created successfully");
            next();
        } catch (err: any) {
            console.error("Error creating notification bot client:", err);
            
            if (err instanceof BadRequestError) {
                res.status(400).send(err.message);
            } else {
                res.status(500).send("Internal server error while creating notification bot client");
            }
        }
    };
}

/**
 * Type guard to check if request has bot client
 * @param req Express request object
 * @returns True if request has bot client attached
 */
export function hasBotClient(req: Request): req is WithBotClient {
    return (req as WithBotClient).botClient !== undefined;
}