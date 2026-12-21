import { expect } from 'chai';
import request from 'supertest';
import { publicUrl } from '../../consts.js';
import { createApp } from '../../../src/createApp.js';
import type { TestDatabase } from '../repository/types.js';
import { databaseTimeouts } from '../repository/consts.js';
import { createTestDatabase } from '../repository/testDatabase.js';
import { PostgresDatabase } from '../../../src/db/postgresDatabase.js';
import { IdentityProviderMock } from '../../mocks/identityProviderMock.js';
import { PostgresAuthRepository } from '../../../src/repository/postgresAuthRepository.js';

type Agent = ReturnType<typeof request.agent>;

describe('auth with a real database', () => {
    let testDatabase: TestDatabase;
    let database: PostgresDatabase;
    let app: ReturnType<typeof createApp>;

    beforeEach(async () => {
        testDatabase = await createTestDatabase();
        const config = { url: testDatabase.url, ...databaseTimeouts };
        database = new PostgresDatabase(config);
        await database.runMigrations();
        const repository = new PostgresAuthRepository(database);
        const provider = new IdentityProviderMock();
        app = createApp(repository, { publicUrl }, provider);
    });

    afterEach(async () => {
        await database.disconnect();
        await testDatabase.drop();
    });

    async function signIn(browser: Agent, subject: string): Promise<string> {
        const start = await browser.get('/api/v1/auth/login/google');
        const state = new URL(start.headers.location).searchParams.get('state');
        const back = await browser.get(`/api/v1/auth/callback/google?code=${subject}&state=${state}`);

        return back.headers.location;
    }

    it('takes a guest to an account, a second device and out again', async () => {
        const laptop = request.agent(app);
        await laptop.post('/api/v1/auth/session');
        await signIn(laptop, 'maria');
        const owner = await laptop.get('/api/v1/auth/validate');
        const phone = request.agent(app);
        await phone.post('/api/v1/auth/session');
        const guest = await phone.get('/api/v1/auth/validate');

        const location = await signIn(phone, 'maria');
        const confirmed = await phone.post('/api/v1/auth/login/confirm');
        const switched = await phone.get('/api/v1/auth/validate');
        await phone.post('/api/v1/auth/logout');
        const after = await phone.post('/api/v1/auth/session');
        const next = await phone.get('/api/v1/auth/validate');
        const still = await laptop.get('/api/v1/auth/validate');

        expect(location).to.equal(`${publicUrl.href}?signIn=confirm`);
        expect(confirmed.body).to.deep.equal({ guest: false });
        expect(switched.body).to.deep.equal({ clientId: owner.body.clientId, guest: false });
        expect(after.status).to.equal(201);
        expect(next.body.clientId).not.to.equal(guest.body.clientId);
        expect(still.body).to.deep.equal({ clientId: owner.body.clientId, guest: false });
    });
});
