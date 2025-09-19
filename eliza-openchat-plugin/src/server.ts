/**
 * Server entry point for the ElizaOS OpenChat Plugin
 * This starts the Express server and handles the OpenChat bot integration
 */
import "dotenv/config";
import app from "./app";
import { getConfig } from "./config";

async function startServer() {
    try {
        const config = getConfig();
        const PORT = config.port || 3000;

        const server = app.listen(PORT, () => {
            console.log(`🚀 ElizaOS OpenChat Plugin server is running on port ${PORT}`);
            console.log(`📋 Bot definition available at: http://localhost:${PORT}/bot_definition`);
            console.log(`💬 Command endpoint: http://localhost:${PORT}/execute_command`);
            console.log(`🔔 Notification endpoint: http://localhost:${PORT}/notify`);
            console.log(`📊 Health check: http://localhost:${PORT}/health`);
            console.log(`📈 Status: http://localhost:${PORT}/status`);
            console.log(`🌐 IC Host: ${config.icHost}`);
            console.log(`🔑 OpenChat Public Key: ${config.openchatPublicKey ? 'Set' : 'Not set'}`);
            console.log(`🔐 Identity Private Key: ${config.identityPrivateKey ? 'Set' : 'Not set'}`);
            console.log(`🗄️ Storage Canister: ${config.openStorageCanisterId || 'Not set'}`);
        });

        // Graceful shutdown handling
        process.on('SIGTERM', () => {
            console.log('SIGTERM received, shutting down gracefully');
            server.close(() => {
                console.log('Server closed');
                process.exit(0);
            });
        });

        process.on('SIGINT', () => {
            console.log('SIGINT received, shutting down gracefully');
            server.close(() => {
                console.log('Server closed');
                process.exit(0);
            });
        });

    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server if this file is run directly
if (require.main === module) {
    startServer();
}