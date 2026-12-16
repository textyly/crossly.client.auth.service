import * as consts from './consts.js';
import { randomBytes } from 'node:crypto';
import type { ISignInManager } from '../managers/types.js';
import type { IIdentityProvider } from '../signin/types.js';
import type { SignInStore } from '../signin/signInStore.js';
import type { SessionCookies } from '../sessions/sessionCookies.js';
import type { SessionResponse } from '@textyly/crossly-client-auth-contracts';
import { Router, type Request, type RequestHandler, type Response } from 'express';

export class SignInController {
    public readonly router: Router = Router();

    public constructor(
        private readonly manager: ISignInManager,
        private readonly cookies: SessionCookies,
        private readonly signIns: SignInStore,
        private readonly publicUrl: URL,
        sameOrigin: RequestHandler,
        private readonly provider?: IIdentityProvider,
    ) {
        this.router.get(consts.loginRoute, this.login.bind(this));
        this.router.get(consts.callbackRoute, this.callback.bind(this));
        this.router.post('/login/confirm', sameOrigin, this.confirm.bind(this));
    }

    private async login(_req: Request, res: Response): Promise<void> {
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

        this.signIns.forgetIdentity(res);
        await this.signIns.rememberAttempt(res, attempt);
        res.redirect(url);
    }

    private async callback(req: Request, res: Response): Promise<void> {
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
            const request = { identity, sessionId, confirmed: false };

            const result = await this.manager.signIn(request);
            if (result.outcome === 'ok') {
                this.cookies.write(res, result.session.sessionId, result.session.expiresAt);
            }
            if (result.outcome === 'confirm') {
                await this.signIns.rememberIdentity(res, identity);
            }
            this.returnToSite(res, result.outcome);
        } catch (error) {
            console.error(`sign-in failed: ${error}`);
            this.returnToSite(res, consts.signInFailed);
        }
    }

    private async confirm(req: Request, res: Response): Promise<void> {
        const identity = await this.signIns.takeIdentity(req, res);
        if (!identity) {
            res.status(409).json(consts.noSignInWaiting);
            return;
        }

        const sessionId = this.cookies.read(req);
        const request = { identity, sessionId, confirmed: true };
        const result = await this.manager.signIn(request);
        if (result.outcome !== 'ok') {
            res.status(409).json(consts.alreadySignedIn);
            return;
        }
        this.cookies.write(res, result.session.sessionId, result.session.expiresAt);

        const answer: SessionResponse = { clientId: result.session.clientId, guest: false };
        res.json(answer);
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
