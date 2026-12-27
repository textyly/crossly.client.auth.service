import type { IssuedSession } from '../sessions/types.js';
import type { Identity, Session } from '../repository/types.js';

export type SessionAnswer = {
    sessionId: string;
    expiresAt: Date;
    guest: boolean;
    provider?: string;
    email?: string;
    created: boolean;
};

export type SignInRequest = {
    identity: Identity;
    sessionId?: string;
};

export type SignInResult =
    | { outcome: 'ok'; session: IssuedSession }
    | { outcome: 'already' };

export interface ISessionManager {
    findSession(sessionId: string): Promise<Session | undefined>;
    createGuestOrRefreshSession(sessionId?: string): Promise<SessionAnswer>;
    removeSession(sessionId: string): Promise<void>;
}

export interface ISignInManager {
    signIn(request: SignInRequest): Promise<SignInResult>;
}
