import { sessionErrors } from './consts.js';
import type { ISessionManager } from '../managers/types.js';
import { Router, type Request, type Response } from 'express';
import type { IInternalValidationController } from './types.js';
import type { SessionCookies } from '../sessions/sessionCookies.js';
import type { AccountResponse } from '@textyly/crossly-client-auth-contracts';

export class ValidationController implements IInternalValidationController {
    public readonly router: Router = Router();

    public constructor(
        private readonly manager: ISessionManager,
        private readonly cookies: SessionCookies,
    ) {
        this.router.get('/account', this.getClientId.bind(this));
    }

    public async getClientId(req: Request, res: Response): Promise<void> {
        const sessionId = this.cookies.read(req);
        if (!sessionId) {
            res.status(401).json(sessionErrors.missing);
        } else {
            const session = await this.manager.findSession(sessionId);
            if (!session) {
                res.status(401).json(sessionErrors.invalid);
            } else {
                const answer: AccountResponse = { clientId: session.clientId };
                res.json(answer);
            }
        }
    }
}
