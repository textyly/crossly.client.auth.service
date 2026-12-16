export type Identity = {
    provider: string;
    subject: string;
    email?: string;
};

export type Session = {
    clientId: string;
    expiresAt: Date;
    guest: boolean;
    email?: string;
};

export type NewSession = {
    idHash: Buffer;
    clientId: string;
    expiresAt: Date;
};

export type NewSignIn = {
    idHash: Buffer;
    kind: string;
    content: object;
    expiresAt: Date;
};

export type SignInRow<Content> = {
    content: Content;
};

export type SessionRow = {
    client_id: string;
    expires_at: Date;
    guest: boolean;
    email: string | null;
};

export type ClientRow = {
    client_id: string;
};

export interface IAuthRepository {
    createClient(clientId: string): Promise<void>;
    findSession(idHash: Buffer): Promise<Session | undefined>;
    createSession(session: NewSession): Promise<void>;
    extendSession(idHash: Buffer, expiresAt: Date): Promise<void>;
    deleteSession(idHash: Buffer): Promise<void>;
    findAccount(identity: Identity): Promise<string | undefined>;
    createIdentity(clientId: string, identity: Identity): Promise<void>;
    recordSignIn(identity: Identity): Promise<void>;
    saveSignIn(signIn: NewSignIn): Promise<void>;
    takeSignIn<Content>(idHash: Buffer, kind: string): Promise<Content | undefined>;
    transaction<Result>(work: (repository: IAuthRepository) => Promise<Result>): Promise<Result>;
    ready(): Promise<boolean>;
}
