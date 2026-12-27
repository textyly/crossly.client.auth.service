import * as consts from './consts.js';
import { randomBytes } from 'node:crypto';
import { googleProviderName } from '../signin/consts.js';
import type { IPublicAccountController } from './types.js';
import type { IIdentityProvider } from '../signin/types.js';
import type { SignInStore } from '../signin/signInStore.js';
import type { SessionCookies } from '../sessions/sessionCookies.js';
import type { ISessionManager, ISignInManager } from '../managers/types.js';
import { Router, type Request, type RequestHandler, type Response } from 'express';
import type { AccountResponse, AccountType } from '@textyly/crossly-client-auth-contracts';

export class AccountController implements IPublicAccountController {
    public readonly router: Router = Router();

    public constructor(
        private readonly sessionManager: ISessionManager,
        private readonly signInManager: ISignInManager,
        private readonly cookies: SessionCookies,
        private readonly signIns: SignInStore,
        private readonly publicUrl: URL,
        sameOrigin: RequestHandler,
        private readonly provider?: IIdentityProvider,
    ) {
        this.router.post('/login', sameOrigin, this.login.bind(this));
        this.router.get('/login/google', this.loginWithProvider.bind(this));
        this.router.get('/callback/google', this.callback.bind(this));
        this.router.post('/logout', sameOrigin, this.logout.bind(this));
        this.router.get('/me', this.me.bind(this));
    }

    public async login(req: Request, res: Response): Promise<void> {
        const sessionId = this.cookies.read(req);
        const session = await this.sessionManager.createGuestOrRefreshSession(sessionId);
        this.cookies.write(res, session.sessionId, session.expiresAt);

        const answer = this.toResponse(session);
        res.status(session.created ? 201 : 200).json(answer);
    }

    public async loginWithProvider(_req: Request, res: Response): Promise<void> {
        if (!this.provider) {
            res.status(503).json(consts.signInNotConfigured);
            return;
        }

        const state = this.randomText();
        const codeVerifier = this.randomText();
        const attempt = { state, codeVerifier };

        let url: string;
        try {
            url = await this.provider.authorizeUrl(attempt);
        } catch (error) {
            console.error(`sign-in could not start: ${error}`);
            this.returnToSite(res, consts.signInFailed);
            return;
        }

        await this.signIns.rememberAttempt(res, attempt);
        res.redirect(url);
    }

    public async callback(req: Request, res: Response): Promise<void> {
        const attempt = await this.signIns.takeAttempt(req, res);
        if (!this.provider || !attempt) {
            console.error('sign-in failed: there is no sign-in in progress for this browser');
            this.returnToSite(res, consts.signInFailed);
            return;
        }

        try {
            const query = new URL(req.originalUrl, this.publicUrl).search;
            const identity = await this.provider.identify(query, attempt);
            const sessionId = this.cookies.read(req);
            const request = { identity, sessionId };

            const result = await this.signInManager.signIn(request);
            if (result.outcome === 'ok') {
                this.cookies.write(res, result.session.sessionId, result.session.expiresAt);
            }
            this.returnToSite(res, result.outcome);
        } catch (error) {
            console.error(`sign-in failed: ${error}`);
            this.returnToSite(res, consts.signInFailed);
        }
    }

    public async logout(req: Request, res: Response): Promise<void> {
        const sessionId = this.cookies.read(req);
        if (sessionId) {
            await this.sessionManager.removeSession(sessionId);
        }
        this.cookies.clear(res);

        res.status(204).end();
    }

    public async me(req: Request, res: Response): Promise<void> {
        const sessionId = this.cookies.read(req);
        if (!sessionId) {
            res.status(401).json(consts.sessionErrors.missing);
        } else {
            const session = await this.sessionManager.findSession(sessionId);
            if (!session) {
                res.status(401).json(consts.sessionErrors.invalid);
            } else {
                const answer = this.toResponse(session);
                res.json(answer);
            }
        }
    }

    private toResponse(session: { provider?: string; email?: string }): AccountResponse {
        const account = this.toAccountType(session.provider);
        return { account, email: session.email };
    }

    private toAccountType(provider?: string): AccountType {
        if (!provider) {
            return 'guest';
        } else if (provider === googleProviderName) {
            return 'google';
        } else {
            throw new Error(`there is no account kind for the provider ${provider}`);
        }
    }

    private returnToSite(res: Response, outcome: string): void {
        const url = new URL(this.publicUrl);
        url.searchParams.set(consts.signInParameter, outcome);

        res.redirect(url.href);
    }

    private randomText(): string {
        return randomBytes(consts.attemptRandomBytes).toString('base64url');
    }
}
