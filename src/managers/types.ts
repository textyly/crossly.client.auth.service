import type { IssuedSession } from '../sessions/types.js';
import type { Identity, Session } from '../repository/types.js';

export type Refreshed = {
    session: Session;
    expiresAt: Date;
};

export type SignInRequest = {
    identity: Identity;
    sessionId?: string;
    confirmed: boolean;
};

export type SignInResult =
    | { outcome: 'ok'; session: IssuedSession }
    | { outcome: 'confirm' }
    | { outcome: 'already' };

export interface ISessionManager {
    find(sessionId: string): Promise<Session | undefined>;
    createGuest(): Promise<IssuedSession>;
    refresh(sessionId: string): Promise<Refreshed | undefined>;
    signOut(sessionId: string): Promise<boolean>;
}

export interface ISignInManager {
    signIn(request: SignInRequest): Promise<SignInResult>;
}
