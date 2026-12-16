import type { IAuthRepository, Identity, NewSession, NewSignIn, Session } from '../../src/repository/types.js';

export class AuthRepositoryMock implements IAuthRepository {
    public readonly clients = new Set<string>();
    public readonly sessions = new Map<string, NewSession>();
    public readonly identities = new Map<string, { clientId: string; email?: string }>();
    public readonly signIns = new Map<string, NewSignIn>();
    public failure?: Error;
    public isReady = true;

    public async createClient(clientId: string): Promise<void> {
        this.failIfAsked();
        this.clients.add(clientId);
    }

    public async findSession(idHash: Buffer): Promise<Session | undefined> {
        this.failIfAsked();
        const session = this.sessions.get(idHash.toString('hex'));
        if (!session || session.expiresAt.getTime() <= Date.now()) {
            return undefined;
        }
        const identity = this.identityOf(session.clientId);
        const { clientId, expiresAt } = session;

        return { clientId, expiresAt, guest: !identity, email: identity?.email };
    }

    public async createSession(session: NewSession): Promise<void> {
        this.sessions.set(session.idHash.toString('hex'), { ...session });
    }

    public async extendSession(idHash: Buffer, expiresAt: Date): Promise<void> {
        const session = this.sessions.get(idHash.toString('hex')) as NewSession;
        session.expiresAt = expiresAt;
    }

    public async deleteSession(idHash: Buffer): Promise<void> {
        this.sessions.delete(idHash.toString('hex'));
    }

    public async findAccount(identity: Identity): Promise<string | undefined> {
        return this.identities.get(this.keyOf(identity))?.clientId;
    }

    public async createIdentity(clientId: string, identity: Identity): Promise<void> {
        const stored = { clientId, email: identity.email };
        this.identities.set(this.keyOf(identity), stored);
    }

    public async recordSignIn(identity: Identity): Promise<void> {
        const stored = this.identities.get(this.keyOf(identity)) as { email?: string };
        stored.email = identity.email;
    }

    public async saveSignIn(signIn: NewSignIn): Promise<void> {
        this.signIns.set(signIn.idHash.toString('hex'), { ...signIn });
    }

    public async takeSignIn<Content>(idHash: Buffer, kind: string): Promise<Content | undefined> {
        const key = idHash.toString('hex');
        const signIn = this.signIns.get(key);
        if (!signIn || signIn.kind !== kind || signIn.expiresAt.getTime() <= Date.now()) {
            return undefined;
        }
        this.signIns.delete(key);

        return signIn.content as Content;
    }

    public async transaction<Result>(work: (repository: IAuthRepository) => Promise<Result>): Promise<Result> {
        return work(this);
    }

    public async ready(): Promise<boolean> {
        return this.isReady;
    }

    private identityOf(clientId: string): { email?: string } | undefined {
        return [...this.identities.values()].find((identity) => identity.clientId === clientId);
    }

    private keyOf(identity: Identity): string {
        return `${identity.provider}/${identity.subject}`;
    }

    private failIfAsked(): void {
        if (this.failure) {
            throw this.failure;
        }
    }
}
