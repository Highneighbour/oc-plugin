import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import { getBotClientFactory } from "./factory";
import { getConfig } from "./config";
import { createCommandChatClient } from "./middleware/botclient";
import { executeCommand, notify, schema } from "./handlers";

/**
 * Create and configure the Express application
 */
export function createApp() {
    const app = express();
    const config = getConfig();
    const factory = getBotClientFactory(config);

    // Configure CORS
    app.use(cors({
        origin: true, // Allow all origins for development
        credentials: true
    }));

    // Configure rate limiting if specified in config
    if (config.rateLimit) {
        const limiter = rateLimit({
            windowMs: config.rateLimit.windowMs,
            max: config.rateLimit.max,
            message: "Too many requests from this IP, please try again later.",
            standardHeaders: true,
            legacyHeaders: false,
        });
        app.use(limiter);
    }

    // Health check endpoint
    app.get("/health", (req, res) => {
        res.status(200).json({
            status: "healthy",
            timestamp: new Date().toISOString(),
            service: "ElizaOS OpenChat Plugin"
        });
    });

    // Bot definition endpoint (required by OpenChat)
    app.get("/bot_definition", schema);
    app.get("/", schema); // Alternative endpoint

    // Command execution endpoint (handles bot commands)
    app.post(
        "/execute_command", 
        express.text(), 
        createCommandChatClient(factory), 
        executeCommand
    );

    // Notification endpoint (receives OpenChat notifications)
    app.post(
        "/notify", 
        express.raw({ type: "application/msgpack" }), 
        notify
    );

    // Additional endpoints for plugin management
    app.get("/status", (req, res) => {
        res.status(200).json({
            plugin: "ElizaOS OpenChat Plugin",
            version: "1.0.0",
            status: "active",
            config: {
                icHost: config.icHost,
                port: config.port,
                // Don't expose sensitive information
                hasPublicKey: !!config.openchatPublicKey,
                hasPrivateKey: !!config.identityPrivateKey,
                hasStorageCanister: !!config.openStorageCanisterId
            }
        });
    });

    // Error handling middleware
    app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
        console.error("Express error:", err);
        res.status(500).json({
            error: "Internal server error",
            message: process.env.NODE_ENV === "development" ? err.message : "Something went wrong"
        });
    });

    // 404 handler
    app.use((req, res) => {
        res.status(404).json({
            error: "Not found",
            message: `Route ${req.method} ${req.path} not found`
        });
    });

    return app;
}

export default createApp();