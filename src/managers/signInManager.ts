import { randomUUID } from 'node:crypto';
import type { IssuedSession } from '../sessions/types.js';
import { sessionLifetimeMs } from '../sessions/consts.js';
import type { IAuthRepository, Identity } from '../repository/types.js';
import { createSecretId, hashSecretId } from '../security/secretIds.js';
import type { ISignInManager, SignInRequest, SignInResult } from './types.js';

export class SignInManager implements ISignInManager {
    public constructor(private readonly repository: IAuthRepository) {}

    public async signIn(request: SignInRequest): Promise<SignInResult> {
        const { identity, sessionId, confirmed } = request;
        const previousHash = sessionId ? hashSecretId(sessionId) : undefined;

        return this.repository.transaction(async (repository): Promise<SignInResult> => {
            const current = previousHash ? await repository.findSession(previousHash) : undefined;
            if (current && !current.guest) {
                return { outcome: 'already' };
            }

            const existing = await repository.findAccount(identity);
            if (existing && current && !confirmed) {
                return { outcome: 'confirm' };
            }

            const promoted = existing ? undefined : current?.clientId;
            const clientId = existing ?? promoted ?? randomUUID();
            if (existing) {
                await repository.recordSignIn(identity);
            } else {
                await this.createAccount(repository, clientId, identity, promoted);
            }
            if (previousHash) {
                await repository.deleteSession(previousHash);
            }

            const session = await this.issueSession(repository, clientId);
            return { outcome: 'ok', session };
        });
    }

    private async createAccount(repository: IAuthRepository, clientId: string, identity: Identity, promoted?: string): Promise<void> {
        if (!promoted) {
            await repository.createClient(clientId);
        }
        await repository.createIdentity(clientId, identity);
    }

    private async issueSession(repository: IAuthRepository, clientId: string): Promise<IssuedSession> {
        const sessionId = createSecretId();
        const idHash = hashSecretId(sessionId);
        const expiresAt = new Date(Date.now() + sessionLifetimeMs);
        const session = { idHash, clientId, expiresAt };
        await repository.createSession(session);

        return { sessionId, clientId, expiresAt };
    }
}
