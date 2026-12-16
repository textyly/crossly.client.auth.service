import type { Attempt } from './types.js';
import type { CookieOptions, Request, Response } from 'express';
import { createSecretId, hashSecretId } from '../security/secretIds.js';
import type { IAuthRepository, Identity } from '../repository/types.js';
import { attemptCookie, pendingCookie, signInLifetimeMs } from './consts.js';

export class SignInStore {
    public constructor(
        private readonly repository: IAuthRepository,
        private readonly secure: boolean,
        private readonly path: string,
    ) {}

    public async rememberAttempt(res: Response, attempt: Attempt): Promise<void> {
        await this.remember(res, attemptCookie, attempt);
    }

    public async takeAttempt(req: Request, res: Response): Promise<Attempt | undefined> {
        return this.take<Attempt>(req, res, attemptCookie);
    }

    public async rememberIdentity(res: Response, identity: Identity): Promise<void> {
        await this.remember(res, pendingCookie, identity);
    }

    public async takeIdentity(req: Request, res: Response): Promise<Identity | undefined> {
        return this.take<Identity>(req, res, pendingCookie);
    }

    public forgetIdentity(res: Response): void {
        const options = this.options();
        res.clearCookie(pendingCookie, options);
    }

    private async remember(res: Response, name: string, content: object): Promise<void> {
        const secretId = createSecretId();
        const idHash = hashSecretId(secretId);
        const expiresAt = new Date(Date.now() + signInLifetimeMs);
        const signIn = { idHash, kind: name, content, expiresAt };
        await this.repository.saveSignIn(signIn);

        const options = { ...this.options(), maxAge: signInLifetimeMs };
        res.cookie(name, secretId, options);
    }

    private async take<Content>(req: Request, res: Response, name: string): Promise<Content | undefined> {
        const value: unknown = req.cookies?.[name];
        const options = this.options();
        res.clearCookie(name, options);
        if (typeof value !== 'string') {
            return undefined;
        }

        const idHash = hashSecretId(value);
        return this.repository.takeSignIn<Content>(idHash, name);
    }

    private options(): CookieOptions {
        return { httpOnly: true, sameSite: 'lax', secure: this.secure, path: this.path };
    }
}
