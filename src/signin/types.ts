import type { Identity } from '../repository/types.js';

export type GoogleConfig = {
    clientId: string;
    clientSecret: string;
};

export type Attempt = {
    state: string;
    codeVerifier: string;
};

export interface IIdentityProvider {
    authorizeUrl(attempt: Attempt): Promise<string>;
    identify(query: string, attempt: Attempt): Promise<Identity>;
}
