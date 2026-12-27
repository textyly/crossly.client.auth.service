import * as queries from './queries.js';
import type { IDatabase, IQueryRunner } from '../db/types.js';
import { StorageUnavailable } from '../errors/storageUnavailable.js';
import type { ClientRow, IAuthRepository, Identity, NewSignIn, Session, SessionRow, SignInRow } from './types.js';

export class PostgresAuthRepository implements IAuthRepository {
    public constructor(
        private readonly database: IDatabase,
        private readonly runner: IQueryRunner = database,
    ) {}

    public async createClient(clientId: string): Promise<void> {
        const values = [clientId];
        await this.runner.query(queries.insertClient, values);
    }

    public async findSession(idHash: Buffer): Promise<Session | undefined> {
        const values = [idHash];
        const { rows } = await this.runner.query<SessionRow>(queries.selectSession, values);
        const row = rows[0];

        return row && this.toSession(row);
    }

    public async createSession(idHash: Buffer, clientId: string, expiresAt: Date): Promise<void> {
        const values = [idHash, clientId, expiresAt];
        await this.runner.query(queries.insertSession, values);
    }

    public async extendSession(idHash: Buffer, expiresAt: Date): Promise<Session | undefined> {
        const values = [idHash, expiresAt];
        const { rows } = await this.runner.query<SessionRow>(queries.extendSession, values);
        const row = rows[0];

        return row && this.toSession(row);
    }

    public async deleteSession(idHash: Buffer): Promise<void> {
        const values = [idHash];
        await this.runner.query(queries.deleteSession, values);
    }

    public async findAccount(identity: Identity): Promise<string | undefined> {
        const values = [identity.provider, identity.subject];
        const { rows } = await this.runner.query<ClientRow>(queries.selectAccount, values);

        return rows[0]?.client_id;
    }

    public async createIdentity(clientId: string, identity: Identity): Promise<void> {
        const values = [identity.provider, identity.subject, clientId, identity.email];
        await this.runner.query(queries.insertIdentity, values);
    }

    public async recordSignIn(identity: Identity): Promise<void> {
        const values = [identity.provider, identity.subject, identity.email];
        await this.runner.query(queries.updateLastSignIn, values);
    }

    public async saveSignIn(signIn: NewSignIn): Promise<void> {
        await this.runner.query(queries.deleteExpiredSignIns);

        const content = JSON.stringify(signIn.content);
        const values = [signIn.idHash, signIn.kind, content, signIn.expiresAt];
        await this.runner.query(queries.insertSignIn, values);
    }

    public async takeSignIn<Content>(idHash: Buffer, kind: string): Promise<Content | undefined> {
        const values = [idHash, kind];
        const { rows } = await this.runner.query<SignInRow<Content>>(queries.takeSignIn, values);

        return rows[0]?.content;
    }

    public async transaction<Result>(work: (repository: IAuthRepository) => Promise<Result>): Promise<Result> {
        return this.database.transaction((runner) => {
            const repository = new PostgresAuthRepository(this.database, runner);
            return work(repository);
        });
    }

    public async ready(): Promise<boolean> {
        try {
            await this.runner.query(queries.pingDatabase);
            return true;
        } catch (error) {
            const reason = error instanceof StorageUnavailable ? error.reason : error;
            console.error(`the database is not ready: ${reason}`);

            return false;
        }
    }

    private toSession(row: SessionRow): Session {
        return {
            clientId: row.client_id,
            expiresAt: row.expires_at,
            guest: row.provider === null,
            provider: row.provider ?? undefined,
            email: row.email ?? undefined,
        };
    }
}
