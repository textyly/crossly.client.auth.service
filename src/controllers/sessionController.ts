import { sessionErrors } from './consts.js';
import type { Session } from '../repository/types.js';
import type { ISessionManager } from '../managers/types.js';
import type { SessionCookies } from '../sessions/sessionCookies.js';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import type { MeResponse, SessionResponse, ValidateResponse } from '@textyly/crossly-client-auth-contracts';

export class SessionController {
    public readonly router: Router = Router();

    public constructor(
        private readonly manager: ISessionManager,
        private readonly cookies: SessionCookies,
        sameOrigin: RequestHandler,
    ) {
        this.router.post('/session', sameOrigin, this.session.bind(this));
        this.router.post('/logout', sameOrigin, this.logout.bind(this));
        this.router.get('/validate', this.validate.bind(this));
        this.router.get('/me', this.me.bind(this));
    }

    private async session(req: Request, res: Response): Promise<void> {
        const sessionId = this.cookies.read(req);
        const refreshed = sessionId ? await this.manager.refresh(sessionId) : undefined;
        if (sessionId && refreshed) {
            this.cookies.write(res, sessionId, refreshed.expiresAt);

            const answer = this.summary(refreshed.session);
            res.json(answer);
            return;
        }

        const issued = await this.manager.createGuest();
        this.cookies.write(res, issued.sessionId, issued.expiresAt);

        const answer: SessionResponse = { guest: true };
        res.status(201).json(answer);
    }

    private async logout(req: Request, res: Response): Promise<void> {
        const sessionId = this.cookies.read(req);
        const signedOut = sessionId ? await this.manager.signOut(sessionId) : false;
        if (signedOut) {
            this.cookies.clear(res);
        }

        res.status(204).end();
    }

    private async validate(req: Request, res: Response): Promise<void> {
        const session = await this.requireSession(req, res);
        if (!session) {
            return;
        }

        const summary = this.summary(session);
        const answer: ValidateResponse = { ...summary, clientId: session.clientId };
        res.json(answer);
    }

    private async me(req: Request, res: Response): Promise<void> {
        const session = await this.requireSession(req, res);
        if (!session) {
            return;
        }

        const summary = this.summary(session);
        const answer: MeResponse = { ...summary, email: session.email };
        res.json(answer);
    }

    private async requireSession(req: Request, res: Response): Promise<Session | undefined> {
        const sessionId = this.cookies.read(req);
        if (!sessionId) {
            res.status(401).json(sessionErrors.missing);
            return undefined;
        }

        const session = await this.manager.find(sessionId);
        if (!session) {
            res.status(401).json(sessionErrors.invalid);
        }

        return session;
    }

    private summary(session: Session): SessionResponse {
        return { guest: session.guest };
    }
}
