import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../../src/createApp.js';
import { authPath, sessionCookie } from './consts.js';
import { ConsoleMock } from '../../mocks/consoleMock.js';
import { errorAnswers } from '../../../src/errors/consts.js';
import { dayMs, foreignOrigin, publicUrl } from '../../consts.js';
import { AuthRepositoryMock } from '../../mocks/authRepositoryMock.js';
import { IdentityProviderMock } from '../../mocks/identityProviderMock.js';
import type { ClientResponse } from '@textyly/crossly-client-auth-contracts';
import { StorageUnavailable } from '../../../src/errors/storageUnavailable.js';
import { healthAnswers, sessionErrors } from '../../../src/controllers/consts.js';

type Agent = ReturnType<typeof request.agent>;

describe('auth API', () => {
    let repository: AuthRepositoryMock;
    let provider: IdentityProviderMock;
    let app: ReturnType<typeof createApp>;
    let written: ConsoleMock;

    beforeEach(() => {
        written = new ConsoleMock();
        written.start();
        repository = new AuthRepositoryMock();
        provider = new IdentityProviderMock();
        app = createApp(repository, { publicUrl }, provider);
    });

    afterEach(() => {
        written.stop();
    });

    function visit(browser: Agent) {
        return browser.post(`${authPath}/login`);
    }

    async function sessionOf(browser: Agent): Promise<ClientResponse> {
        const answer = await browser.get(`${authPath}/client`);

        return answer.body;
    }

    async function signIn(browser: Agent, subject: string): Promise<string> {
        const start = await browser.get(`${authPath}/login/google`);
        const state = new URL(start.headers.location).searchParams.get('state');
        const back = await browser.get(`${authPath}/callback/google?code=${subject}&state=${state}`);

        return back.headers.location;
    }

    function cookieFrom(response: request.Response, name: string): string {
        const lines = response.headers['set-cookie'] as unknown as string[];
        const line = lines.find((entry) => entry.startsWith(`${name}=`) && !entry.startsWith(`${name}=;`));

        return (line as string).split(';')[0];
    }

    function outcome(name: string): string {
        return `${publicUrl.href}?signIn=${name}`;
    }

    it('answers /health and /ready without a session', async () => {
        const health = await request(app).get('/health');
        const ready = await request(app).get('/ready');

        expect(health.body).to.deep.equal(healthAnswers.healthy);
        expect(ready.body).to.deep.equal(healthAnswers.ready);
    });

    it('is not ready when the database cannot be reached', async () => {
        repository.isReady = false;

        const ready = await request(app).get('/ready');

        expect(ready.status).to.equal(503);
    });

    it('makes a new visitor a guest, with a cookie that scripts cannot read', async () => {
        const response = await request(app).post(`${authPath}/login`);

        const cookie = (response.headers['set-cookie'] as unknown as string[])[0];
        expect(response.status).to.equal(201);
        expect(response.body).to.deep.equal({ account: 'guest' });
        expect(cookie).to.include('HttpOnly').and.include('SameSite=Lax').and.include('Path=/');
    });

    it('gives the same guest back on the next visit', async () => {
        const browser = request.agent(app);
        await visit(browser);
        const first = await sessionOf(browser);

        const second = await visit(browser);

        const same = await sessionOf(browser);
        expect(second.status).to.equal(200);
        expect(same).to.deep.equal(first);
    });

    it('makes a new guest for a session it does not know', async () => {
        const response = await request(app).post(`${authPath}/login`).set('Cookie', `${sessionCookie}=made-up`);

        expect(response.status).to.equal(201);
        expect(cookieFrom(response, sessionCookie)).not.to.include('made-up');
    });

    it('tells services whose session it is', async () => {
        const browser = request.agent(app);
        await visit(browser);

        const answer = await sessionOf(browser);

        expect(answer).to.have.all.keys('clientId');
        expect(answer.clientId).to.be.a('string');
    });

    it('tells who the visitor is without extending the session', async () => {
        const browser = request.agent(app);
        await visit(browser);
        const stored = [...repository.sessions.values()][0];
        const expiresAt = new Date(Date.now() + dayMs);
        stored.expiresAt = expiresAt;

        const guest = await browser.get(`${authPath}/me`);
        await signIn(browser, 'maria');
        const account = await browser.get(`${authPath}/me`);
        const without = await request(app).get(`${authPath}/me`);

        expect(guest.body).to.deep.equal({ account: 'guest' });
        expect(stored.expiresAt).to.equal(expiresAt);
        expect(account.body).to.deep.equal({ account: 'google', email: 'maria@example.test' });
        expect(without.status).to.equal(401);
        expect(without.body).to.deep.equal(sessionErrors.missing);
    });

    it('answers 401 on /me for an unknown session', async () => {
        const unknown = await request(app).get(`${authPath}/me`).set('Cookie', `${sessionCookie}=made-up`);

        expect(unknown.status).to.equal(401);
        expect(unknown.body).to.deep.equal(sessionErrors.invalid);
    });

    it('answers 500 on /me for an account of a provider it has no kind for', async () => {
        const browser = request.agent(app);
        await visit(browser);
        const [session] = repository.sessions.values();
        repository.identities.set('other:subject', { clientId: session.clientId, provider: 'other' });

        const answer = await browser.get(`${authPath}/me`);

        expect(answer.status).to.equal(500);
        expect(answer.body).to.deep.equal(errorAnswers.internal);
    });

    it('answers 401 without a session or with an unknown one', async () => {
        const without = await request(app).get(`${authPath}/client`);
        const unknown = await request(app).get(`${authPath}/client`).set('Cookie', `${sessionCookie}=made-up`);

        expect(without.status).to.equal(401);
        expect(unknown.status).to.equal(401);
    });

    it('never lets an answer be cached', async () => {
        const response = await request(app).get(`${authPath}/client`);

        expect(response.headers['cache-control']).to.equal('no-store');
    });

    it('refuses changes asked for by another site', async () => {
        const foreign = await request(app).post(`${authPath}/login`).set('Origin', foreignOrigin);
        const own = await request(app).post(`${authPath}/login`).set('Origin', publicUrl.origin);
        const leaving = await request(app).post(`${authPath}/logout`).set('Origin', foreignOrigin);

        expect(foreign.status).to.equal(403);
        expect(own.status).to.equal(201);
        expect(leaving.status).to.equal(403);
    });

    it('keeps the client id when a guest signs in for the first time', async () => {
        const browser = request.agent(app);
        await visit(browser);
        const guest = await sessionOf(browser);

        const location = await signIn(browser, 'maria');

        const account = await sessionOf(browser);
        const signedIn = await visit(browser);
        expect(location).to.equal(outcome('ok'));
        expect(signedIn.body).to.deep.equal({ account: 'google', email: 'maria@example.test' });
        expect(account.clientId).to.equal(guest.clientId);
    });

    it('switches a guest to an existing account', async () => {
        const laptop = request.agent(app);
        await visit(laptop);
        await signIn(laptop, 'maria');
        const owner = await sessionOf(laptop);
        const phone = request.agent(app);
        await visit(phone);
        const guest = await sessionOf(phone);

        const location = await signIn(phone, 'maria');

        const after = await sessionOf(phone);
        const signedIn = await visit(phone);
        expect(location).to.equal(outcome('ok'));
        expect(after.clientId).to.equal(owner.clientId);
        expect(after.clientId).not.to.equal(guest.clientId);
        expect(signedIn.body).to.deep.equal({ account: 'google', email: 'maria@example.test' });
    });

    it('does not sign in again while signed in', async () => {
        const browser = request.agent(app);
        await signIn(browser, 'maria');

        const location = await signIn(browser, 'petar');

        expect(location).to.equal(outcome('already'));
    });

    it('rejects a callback that does not belong to this browser', async () => {
        const browser = request.agent(app);
        await browser.get(`${authPath}/login/google`);

        const wrongState = await browser.get(`${authPath}/callback/google?code=maria&state=forged`);
        const noAttempt = await request(app).get(`${authPath}/callback/google?code=maria&state=forged`);

        expect(wrongState.headers.location).to.equal(outcome('failed'));
        expect(noAttempt.headers.location).to.equal(outcome('failed'));
        expect(written.errors).to.have.lengthOf(2);
    });

    it('returns to the site when the provider cannot be reached', async () => {
        provider.unreachable = true;

        const response = await request(app).get(`${authPath}/login/google`);

        expect(response.headers.location).to.equal(outcome('failed'));
    });

    it('says sign-in is not configured when there is no provider', async () => {
        const guestsOnly = createApp(repository, { publicUrl });

        const login = await request(guestsOnly).get(`${authPath}/login/google`);
        const guest = await request(guestsOnly).post(`${authPath}/login`);

        expect(login.status).to.equal(503);
        expect(guest.status).to.equal(201);
    });

    it('ends the session on the server when an account signs out', async () => {
        const browser = request.agent(app);
        await visit(browser);
        const start = await sessionOf(browser);
        const location = await signIn(browser, 'maria');
        const signedIn = await browser.post(`${authPath}/login`);

        const logout = await browser.post(`${authPath}/logout`);
        const after = await visit(browser);
        const next = await sessionOf(browser);

        expect(location).to.equal(outcome('ok'));
        expect(signedIn.body.account).to.equal('google');
        expect(logout.status).to.equal(204);
        expect(after.status).to.equal(201);
        expect(next.clientId).not.to.equal(start.clientId);
        expect(repository.sessions.size).to.equal(1);
    });

    it('ends the session of a guest who signs out', async () => {
        const browser = request.agent(app);
        await visit(browser);
        const guest = await sessionOf(browser);

        const logout = await browser.post(`${authPath}/logout`);
        const unknown = await browser.get(`${authPath}/client`);
        const next = await visit(browser);

        const after = await sessionOf(browser);
        expect(logout.status).to.equal(204);
        expect(unknown.status).to.equal(401);
        expect(next.status).to.equal(201);
        expect(after.clientId).not.to.equal(guest.clientId);
    });

    it('answers 503 when the database cannot be used', async () => {
        repository.failure = new StorageUnavailable('connection refused');

        const response = await request(app).post(`${authPath}/login`);

        expect(response.status).to.equal(503);
    });
});
