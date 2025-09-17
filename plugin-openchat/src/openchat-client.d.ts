/**
 * Type declarations for @open-ic/openchat-botclient-ts
 * This module may not be available during development
 */

declare module '@open-ic/openchat-botclient-ts' {
  export class BotClientFactory {
    constructor(config: {
      openchatPublicKey: string;
      icHost: string;
      identityPrivateKey: string;
      openStorageCanisterId: string;
    });

    createClientFromCommandJwt(jwt: string): Promise<any>;
    createClientInAutonomousContext(context: {
      scope: string;
      apiGatewayUrl: string;
      autonomousPermissions?: string;
    }): Promise<any>;
  }
}