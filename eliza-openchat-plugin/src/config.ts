import "dotenv/config";
import { OpenChatConfig, OpenChatEnvVars } from "./types";

/**
 * Validates that all required environment variables are present
 */
function validateEnvironmentVariables(): OpenChatEnvVars {
    const requiredVars = [
        'OC_PUBLIC',
        'IC_HOST', 
        'IDENTITY_PRIVATE',
        'STORAGE_INDEX_CANISTER'
    ];

    const missing = requiredVars.filter(varName => !process.env[varName]);
    
    if (missing.length > 0) {
        throw new Error(
            `Missing required environment variables: ${missing.join(', ')}\n` +
            'Please ensure these are set in your .env file or environment:\n' +
            '- OC_PUBLIC: OpenChat public key\n' +
            '- IC_HOST: Internet Computer host URL\n' +
            '- IDENTITY_PRIVATE: Private identity key for authentication\n' +
            '- STORAGE_INDEX_CANISTER: Storage index canister ID'
        );
    }

    return {
        OC_PUBLIC: process.env.OC_PUBLIC!,
        IC_HOST: process.env.IC_HOST!,
        IDENTITY_PRIVATE: process.env.IDENTITY_PRIVATE!,
        STORAGE_INDEX_CANISTER: process.env.STORAGE_INDEX_CANISTER!,
        PORT: process.env.PORT,
        NODE_ENV: process.env.NODE_ENV
    };
}

/**
 * Creates OpenChat configuration from environment variables
 */
export function createOpenChatConfig(): OpenChatConfig {
    const envVars = validateEnvironmentVariables();
    
    return {
        openchatPublicKey: envVars.OC_PUBLIC,
        icHost: envVars.IC_HOST,
        identityPrivateKey: envVars.IDENTITY_PRIVATE,
        openStorageCanisterId: envVars.STORAGE_INDEX_CANISTER,
        port: envVars.PORT ? parseInt(envVars.PORT, 10) : 3000,
        rateLimit: {
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 100 // limit each IP to 100 requests per windowMs
        }
    };
}

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG = {
    PORT: 3000,
    RATE_LIMIT_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    RATE_LIMIT_MAX_REQUESTS: 100,
    NODE_ENV: 'development'
};

/**
 * Validates the configuration object
 */
export function validateConfig(config: OpenChatConfig): void {
    const errors: string[] = [];

    if (!config.openchatPublicKey) {
        errors.push('openchatPublicKey is required');
    }

    if (!config.icHost) {
        errors.push('icHost is required');
    }

    if (!config.identityPrivateKey) {
        errors.push('identityPrivateKey is required');
    }

    if (!config.openStorageCanisterId) {
        errors.push('openStorageCanisterId is required');
    }

    if (config.port && (config.port < 1 || config.port > 65535)) {
        errors.push('port must be between 1 and 65535');
    }

    if (errors.length > 0) {
        throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
    }
}

/**
 * Gets the current configuration
 */
export function getConfig(): OpenChatConfig {
    const config = createOpenChatConfig();
    validateConfig(config);
    return config;
}