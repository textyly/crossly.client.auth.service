import { expect } from 'chai';
import * as consts from './consts.js';
import * as queries from './queries.js';
import { randomUUID } from 'node:crypto';
import type { TestDatabase } from './types.js';
import { dayMs, maria } from '../../consts.js';
import { createTestDatabase } from './testDatabase.js';
import { hashSecretId } from '../../../src/security/secretIds.js';
import { PostgresDatabase } from '../../../src/db/postgresDatabase.js';
import { PostgresAuthRepository } from '../../../src/repository/postgresAuthRepository.js';

describe('PostgresAuthRepository', () => {
    let testDatabase: TestDatabase;
    let database: PostgresDatabase;
    let repository: PostgresAuthRepository;

    beforeEach(async () => {
        testDatabase = await createTestDatabase();
        const config = { url: testDatabase.url, ...consts.databaseTimeouts };
        database = new PostgresDatabase(config);
        await database.runMigrations();
        repository = new PostgresAuthRepository(database);
    });

    afterEach(async () => {
        await database.disconnect();
        await testDatabase.drop();
    });

    function inDays(days: number): Date {
        return new Date(Date.now() + days * dayMs);
    }

    async function newSession(secretId: string, expiresAt: Date): Promise<string> {
        const clientId = randomUUID();
        const idHash = hashSecretId(secretId);
        await repository.createClient(clientId);
        await repository.createSession({ idHash, clientId, expiresAt });

        return clientId;
    }

    it('finds a session of a guest until it expires', async () => {
        const clientId = await newSession('live', inDays(1));
        await newSession('old', inDays(-1));

        const live = await repository.findSession(hashSecretId('live'));
        const old = await repository.findSession(hashSecretId('old'));

        expect(live).to.deep.include({ clientId, guest: true });
        expect(old).to.equal(undefined);
    });

    it('is no guest once an identity belongs to the client', async () => {
        const clientId = await newSession('live', inDays(1));

        await repository.createIdentity(clientId, maria);

        const session = await repository.findSession(hashSecretId('live'));
        const account = await repository.findAccount(maria);
        expect(session).to.deep.include({ guest: false, email: maria.email });
        expect(account).to.equal(clientId);
    });

    it('allows one identity per client', async () => {
        const clientId = await newSession('live', inDays(1));
        await repository.createIdentity(clientId, maria);
        const second = { ...maria, subject: 'another' };

        const failure = await repository.createIdentity(clientId, second).catch((error: unknown) => error);

        expect(failure).to.be.instanceOf(Error);
    });

    it('extends and deletes sessions', async () => {
        await newSession('live', inDays(1));
        const idHash = hashSecretId('live');
        const later = inDays(30);

        await repository.extendSession(idHash, later);
        const extended = await repository.findSession(idHash);
        await repository.deleteSession(idHash);
        const deleted = await repository.findSession(idHash);

        expect(extended?.expiresAt.getTime()).to.equal(later.getTime());
        expect(deleted).to.equal(undefined);
    });

    it('gives a waiting sign-in out once, and only for its kind', async () => {
        const idHash = hashSecretId('note');
        const signIn = { idHash, kind: 'attempt', content: { state: 'abc' }, expiresAt: inDays(1) };
        await repository.saveSignIn(signIn);

        const wrongKind = await repository.takeSignIn(idHash, 'other');
        const first = await repository.takeSignIn(idHash, 'attempt');
        const second = await repository.takeSignIn(idHash, 'attempt');

        expect(wrongKind).to.equal(undefined);
        expect(first).to.deep.equal({ state: 'abc' });
        expect(second).to.equal(undefined);
    });

    it('forgets expired sign-ins', async () => {
        const expired = { idHash: hashSecretId('old'), kind: 'attempt', content: {}, expiresAt: inDays(-1) };
        const fresh = { idHash: hashSecretId('new'), kind: 'attempt', content: {}, expiresAt: inDays(1) };
        await repository.saveSignIn(expired);

        const taken = await repository.takeSignIn(expired.idHash, 'attempt');
        await repository.saveSignIn(fresh);

        const { rows } = await database.query<{ count: number }>(queries.countSignIns);
        expect(taken).to.equal(undefined);
        expect(rows[0].count).to.equal(1);
    });
});
