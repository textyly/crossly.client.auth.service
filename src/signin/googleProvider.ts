import * as oidc from 'openid-client';
import type { Identity } from '../repository/types.js';
import type { Attempt, GoogleConfig, IIdentityProvider } from './types.js';
import { googleIssuer, googleProviderName, googleScope } from './consts.js';

export class GoogleProvider implements IIdentityProvider {
    private discovered?: Promise<oidc.Configuration>;

    public constructor(
        private readonly config: GoogleConfig,
        private readonly callbackUrl: URL,
    ) {}

    public async authorizeUrl(attempt: Attempt): Promise<string> {
        const configuration = await this.discover();
        const codeChallenge = await oidc.calculatePKCECodeChallenge(attempt.codeVerifier);
        const parameters = {
            redirect_uri: this.callbackUrl.href,
            scope: googleScope,
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
            state: attempt.state,
        };

        return oidc.buildAuthorizationUrl(configuration, parameters).href;
    }

    public async identify(query: string, attempt: Attempt): Promise<Identity> {
        const configuration = await this.discover();
        const currentUrl = new URL(this.callbackUrl);
        currentUrl.search = query;
        const checks = { pkceCodeVerifier: attempt.codeVerifier, expectedState: attempt.state };

        const tokens = await oidc.authorizationCodeGrant(configuration, currentUrl, checks);
        const claims = tokens.claims();
        if (!claims?.sub) {
            throw new Error('Google answered without a subject');
        }
        const email = typeof claims.email === 'string' ? claims.email : undefined;

        return { provider: googleProviderName, subject: claims.sub, email };
    }

    private discover(): Promise<oidc.Configuration> {
        this.discovered ??= this.fetchConfiguration();
        return this.discovered;
    }

    private async fetchConfiguration(): Promise<oidc.Configuration> {
        try {
            const issuer = new URL(googleIssuer);
            return await oidc.discovery(issuer, this.config.clientId, this.config.clientSecret);
        } catch (error) {
            this.discovered = undefined;
            throw error;
        }
    }
}
