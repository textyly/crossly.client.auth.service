import { randomUUID } from 'node:crypto';
import type { IssuedSession } from '../sessions/types.js';
import { sessionLifetimeMs } from '../sessions/consts.js';
import type { ISessionManager, SessionAnswer } from './types.js';
import type { IAuthRepository, Session } from '../repository/types.js';
import { createSecretId, hashSecretId } from '../security/secretIds.js';

export class SessionManager implements ISessionManager {
    public constructor(private readonly repository: IAuthRepository) { }

    public async findSession(sessionId: string): Promise<Session | undefined> {
        const idHash = hashSecretId(sessionId);
        return this.repository.findSession(idHash);
    }

    public async createGuestOrRefreshSession(sessionId?: string): Promise<SessionAnswer> {
        return this.repository.transaction(async (repository): Promise<SessionAnswer> => {
            const extendedSession = sessionId ? await this.extendSession(repository, sessionId) : undefined;
            if (sessionId && extendedSession) {
                const { expiresAt, guest, provider, email } = extendedSession;
                return { sessionId, expiresAt, guest, provider, email, created: false };
            } else {
                const guestSession = await this.createGuest(repository);
                const { sessionId: guestSessionId, expiresAt } = guestSession;
                return { sessionId: guestSessionId, expiresAt, guest: true, created: true };
            }
        });
    }

    public async removeSession(sessionId: string): Promise<void> {
        const idHash = hashSecretId(sessionId);
        await this.repository.deleteSession(idHash);
    }

    private async extendSession(repository: IAuthRepository, sessionId: string): Promise<Session | undefined> {
        const idHash = hashSecretId(sessionId);
        const expiresAt = new Date(Date.now() + sessionLifetimeMs);

        return repository.extendSession(idHash, expiresAt);
    }

    private async createGuest(repository: IAuthRepository): Promise<IssuedSession> {
        const clientId = randomUUID();
        await repository.createClient(clientId);

        const sessionId = createSecretId();
        const idHash = hashSecretId(sessionId);
        const expiresAt = new Date(Date.now() + sessionLifetimeMs);
        await repository.createSession(idHash, clientId, expiresAt);

        return { sessionId, clientId, expiresAt };
    }
}
