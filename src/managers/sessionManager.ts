import { randomUUID } from 'node:crypto';
import type { IssuedSession } from '../sessions/types.js';
import type { ISessionManager, Refreshed } from './types.js';
import type { IAuthRepository, Session } from '../repository/types.js';
import { createSecretId, hashSecretId } from '../security/secretIds.js';
import { extendOnceEveryMs, sessionLifetimeMs } from '../sessions/consts.js';

export class SessionManager implements ISessionManager {
    public constructor(private readonly repository: IAuthRepository) {}

    public async find(sessionId: string): Promise<Session | undefined> {
        const idHash = hashSecretId(sessionId);
        return this.repository.findSession(idHash);
    }

    public async createGuest(): Promise<IssuedSession> {
        return this.repository.transaction(async (repository) => {
            const clientId = randomUUID();
            await repository.createClient(clientId);

            const sessionId = createSecretId();
            const idHash = hashSecretId(sessionId);
            const expiresAt = new Date(Date.now() + sessionLifetimeMs);
            const session = { idHash, clientId, expiresAt };
            await repository.createSession(session);

            return { sessionId, clientId, expiresAt };
        });
    }

    public async refresh(sessionId: string): Promise<Refreshed | undefined> {
        const session = await this.find(sessionId);
        if (!session) {
            return undefined;
        }

        const expiresAt = new Date(Date.now() + sessionLifetimeMs);
        if (expiresAt.getTime() - session.expiresAt.getTime() < extendOnceEveryMs) {
            return { session, expiresAt: session.expiresAt };
        }

        const idHash = hashSecretId(sessionId);
        await this.repository.extendSession(idHash, expiresAt);

        return { session, expiresAt };
    }

    public async signOut(sessionId: string): Promise<boolean> {
        const session = await this.find(sessionId);
        if (!session || session.guest) {
            return false;
        }

        const idHash = hashSecretId(sessionId);
        await this.repository.deleteSession(idHash);

        return true;
    }
}
