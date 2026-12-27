import { expect } from 'chai';
import { maria, petar } from '../../consts.js';
import { hashSecretId } from '../../../src/security/secretIds.js';
import type { SignInResult } from '../../../src/managers/types.js';
import type { IssuedSession } from '../../../src/sessions/types.js';
import { AuthRepositoryMock } from '../../mocks/authRepositoryMock.js';
import { SignInManager } from '../../../src/managers/signInManager.js';
import { SessionManager } from '../../../src/managers/sessionManager.js';

describe('SignInManager', () => {
    let repository: AuthRepositoryMock;
    let sessions: SessionManager;
    let manager: SignInManager;

    beforeEach(() => {
        repository = new AuthRepositoryMock();
        sessions = new SessionManager(repository);
        manager = new SignInManager(repository);
    });

    function sessionOf(result: SignInResult): IssuedSession {
        expect(result.outcome).to.equal('ok');
        return (result as { session: IssuedSession }).session;
    }

    async function find(sessionId: string) {
        const idHash = hashSecretId(sessionId);
        return repository.findSession(idHash);
    }

    async function startGuest() {
        const answer = await sessions.createGuestOrRefreshSession();
        const stored = await find(answer.sessionId);

        return { sessionId: answer.sessionId, clientId: stored?.clientId as string };
    }

    it('turns the guest into the account, keeping its client id', async () => {
        const guest = await startGuest();
        const request = { identity: maria, sessionId: guest.sessionId };

        const account = sessionOf(await manager.signIn(request));

        expect(account.clientId).to.equal(guest.clientId);
        expect((await find(account.sessionId))?.guest).to.equal(false);
    });

    it('ends the guest session, so a copied cookie stops working', async () => {
        const guest = await startGuest();
        const request = { identity: maria, sessionId: guest.sessionId };

        await manager.signIn(request);

        expect(await find(guest.sessionId)).to.equal(undefined);
        expect(repository.sessions.size).to.equal(1);
    });

    it('switches a guest to an account that already exists, and leaves the guest client behind', async () => {
        const first = await startGuest();
        await manager.signIn({ identity: maria, sessionId: first.sessionId });
        const second = await startGuest();
        const request = { identity: maria, sessionId: second.sessionId };

        const account = sessionOf(await manager.signIn(request));

        expect(account.clientId).to.equal(first.clientId);
        expect(await find(second.sessionId)).to.equal(undefined);
        expect(repository.clients.has(second.clientId)).to.equal(true);
    });

    it('refuses to sign in while already signed in', async () => {
        const account = sessionOf(await manager.signIn({ identity: maria }));
        const request = { identity: petar, sessionId: account.sessionId };

        const result = await manager.signIn(request);

        expect(result).to.deep.equal({ outcome: 'already' });
    });

    it('creates an account when there is no guest session', async () => {
        const account = sessionOf(await manager.signIn({ identity: maria }));

        expect(repository.clients.has(account.clientId)).to.equal(true);
    });
});
