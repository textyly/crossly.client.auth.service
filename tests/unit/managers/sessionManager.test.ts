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
        const first = await manager.createGuest();
        const second = await manager.createGuest();

        expect(first.clientId).not.to.equal(second.clientId);
        expect(first.sessionId).not.to.equal(second.sessionId);
        expect(first.sessionId.length).to.be.at.least(43);
    });

    it('stores only the hash of the session id', async () => {
        const issued = await manager.createGuest();

        const stored = [...repository.sessions.keys()];

        expect(stored).to.have.lengthOf(1);
        expect(stored[0]).not.to.include(issued.sessionId);
        expect(storedSession(issued.sessionId)).not.to.equal(undefined);
    });

    it('keeps a session for a year', async () => {
        const issued = await manager.createGuest();

        expect(daysLeft(issued.sessionId)).to.equal(365);
    });

    it('does not write the expiry again within a day', async () => {
        const issued = await manager.createGuest();
        const before = storedSession(issued.sessionId)?.expiresAt;

        const refreshed = await manager.refresh(issued.sessionId);

        expect(refreshed?.expiresAt).to.equal(before);
    });

    it('extends a session that is used after a day', async () => {
        const issued = await manager.createGuest();
        const session = storedSession(issued.sessionId) as { expiresAt: Date };
        session.expiresAt = new Date(Date.now() + 10 * dayMs);

        await manager.refresh(issued.sessionId);

        expect(daysLeft(issued.sessionId)).to.equal(365);
    });

    it('does not revive an expired session', async () => {
        const issued = await manager.createGuest();
        const session = storedSession(issued.sessionId) as { expiresAt: Date };
        session.expiresAt = new Date(Date.now() - dayMs);

        const refreshed = await manager.refresh(issued.sessionId);

        expect(refreshed).to.equal(undefined);
    });

    it('signs out an account but never a guest', async () => {
        const issued = await manager.createGuest();
        const asGuest = await manager.signOut(issued.sessionId);
        await repository.createIdentity(issued.clientId, maria);

        const asAccount = await manager.signOut(issued.sessionId);

        expect(asGuest).to.equal(false);
        expect(asAccount).to.equal(true);
        expect(storedSession(issued.sessionId)).to.equal(undefined);
    });
});
