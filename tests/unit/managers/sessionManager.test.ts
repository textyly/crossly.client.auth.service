import { expect } from 'chai';
import { dayMs, maria } from '../../consts.js';
import { hashSecretId } from '../../../src/security/secretIds.js';
import { AuthRepositoryMock } from '../../mocks/authRepositoryMock.js';
import { SessionManager } from '../../../src/managers/sessionManager.js';

describe('SessionManager', () => {
    let repository: AuthRepositoryMock;
    let manager: SessionManager;

    beforeEach(() => {
        repository = new AuthRepositoryMock();
        manager = new SessionManager(repository);
    });

    function storedSession(sessionId: string) {
        const key = hashSecretId(sessionId).toString('hex');
        return repository.sessions.get(key);
    }

    function daysLeft(sessionId: string): number {
        const session = storedSession(sessionId);
        const left = (session?.expiresAt.getTime() ?? 0) - Date.now();

        return Math.round(left / dayMs);
    }

    it('gives every guest its own client and a long random session id', async () => {
        const first = await manager.createGuestOrRefreshSession();
        const second = await manager.createGuestOrRefreshSession();

        expect(repository.clients.size).to.equal(2);
        expect(first.sessionId).not.to.equal(second.sessionId);
        expect(first.sessionId.length).to.be.at.least(43);
    });

    it('starts a guest when there is no session id', async () => {
        const answer = await manager.createGuestOrRefreshSession();

        expect(answer).to.deep.include({ guest: true, created: true });
        expect(answer.provider).to.equal(undefined);
        expect(answer.email).to.equal(undefined);
    });

    it('stores only the hash of the session id', async () => {
        const answer = await manager.createGuestOrRefreshSession();

        const stored = [...repository.sessions.keys()];

        expect(stored).to.have.lengthOf(1);
        expect(stored[0]).not.to.include(answer.sessionId);
        expect(storedSession(answer.sessionId)).not.to.equal(undefined);
    });

    it('keeps a session for a year', async () => {
        const answer = await manager.createGuestOrRefreshSession();

        expect(daysLeft(answer.sessionId)).to.equal(365);
    });

    it('resumes a live session and extends it', async () => {
        const started = await manager.createGuestOrRefreshSession();
        const session = storedSession(started.sessionId) as { expiresAt: Date };
        session.expiresAt = new Date(Date.now() + 10 * dayMs);

        const resumed = await manager.createGuestOrRefreshSession(started.sessionId);

        expect(resumed).to.deep.include({ sessionId: started.sessionId, guest: true, created: false });
        expect(daysLeft(started.sessionId)).to.equal(365);
        expect(repository.clients.size).to.equal(1);
    });

    it('answers the provider and the email for the session of an account', async () => {
        const started = await manager.createGuestOrRefreshSession();
        const session = storedSession(started.sessionId) as { clientId: string };
        await repository.createIdentity(session.clientId, maria);

        const resumed = await manager.createGuestOrRefreshSession(started.sessionId);

        expect(resumed).to.deep.include({ guest: false, provider: 'google', email: maria.email, created: false });
    });

    it('starts a new guest for a session id it does not know', async () => {
        const answer = await manager.createGuestOrRefreshSession('made-up');

        expect(answer).to.deep.include({ guest: true, created: true });
        expect(answer.sessionId).not.to.equal('made-up');
        expect(repository.clients.size).to.equal(1);
    });

    it('does not revive an expired session', async () => {
        const started = await manager.createGuestOrRefreshSession();
        const session = storedSession(started.sessionId) as { expiresAt: Date };
        session.expiresAt = new Date(Date.now() - dayMs);

        const answer = await manager.createGuestOrRefreshSession(started.sessionId);

        expect(answer.created).to.equal(true);
        expect(answer.sessionId).not.to.equal(started.sessionId);
        expect(session.expiresAt.getTime()).to.be.below(Date.now());
    });

    it('finds a live session, but not an unknown or an expired one', async () => {
        const live = await manager.createGuestOrRefreshSession();
        const old = await manager.createGuestOrRefreshSession();
        const session = storedSession(old.sessionId) as { expiresAt: Date };
        session.expiresAt = new Date(Date.now() - dayMs);

        const found = await manager.findSession(live.sessionId);
        const expired = await manager.findSession(old.sessionId);
        const unknown = await manager.findSession('made-up');

        expect(found).to.deep.include({ guest: true });
        expect(expired).to.equal(undefined);
        expect(unknown).to.equal(undefined);
    });

    it('removes the session of a guest and of an account', async () => {
        const guest = await manager.createGuestOrRefreshSession();
        const account = await manager.createGuestOrRefreshSession();
        const session = storedSession(account.sessionId) as { clientId: string };
        await repository.createIdentity(session.clientId, maria);

        await manager.removeSession(guest.sessionId);
        await manager.removeSession(account.sessionId);

        expect(repository.sessions.size).to.equal(0);
    });
});
