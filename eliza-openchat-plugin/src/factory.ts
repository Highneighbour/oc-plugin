import { BotClientFactory } from "@open-ic/openchat-botclient-ts";
import { OpenChatConfig } from "./types";

/**
 * Creates and configures the OpenChat BotClientFactory
 * This factory is used to create BotClient instances for handling OpenChat interactions
 */
export function createBotClientFactory(config: OpenChatConfig): BotClientFactory {
    return new BotClientFactory({
        openchatPublicKey: config.openchatPublicKey,
        icHost: config.icHost,
        identityPrivateKey: config.identityPrivateKey,
        openStorageCanisterId: config.openStorageCanisterId,
    });
}

/**
 * Global factory instance (initialized once)
 */
let factoryInstance: BotClientFactory | null = null;

/**
 * Gets or creates the global BotClientFactory instance
 */
export function getBotClientFactory(config: OpenChatConfig): BotClientFactory {
    if (!factoryInstance) {
        factoryInstance = createBotClientFactory(config);
    }
    return factoryInstance;
}

/**
 * Resets the factory instance (useful for testing or reconfiguration)
 */
export function resetBotClientFactory(): void {
    factoryInstance = null;
}