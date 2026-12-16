import { sessionCookie } from './consts.js';
import type { CookieOptions, Request, Response } from 'express';

export class SessionCookies {
    public constructor(private readonly secure: boolean) {}

    public read(req: Request): string | undefined {
        const value: unknown = req.cookies?.[sessionCookie];
        return typeof value === 'string' && value.length > 0 ? value : undefined;
    }

    public write(res: Response, sessionId: string, expiresAt: Date): void {
        const maxAge = Math.max(0, expiresAt.getTime() - Date.now());
        const options = { ...this.options(), maxAge };

        res.cookie(sessionCookie, sessionId, options);
    }

    public clear(res: Response): void {
        const options = this.options();
        res.clearCookie(sessionCookie, options);
    }

    private options(): CookieOptions {
        return { httpOnly: true, sameSite: 'lax', secure: this.secure, path: '/' };
    }
}
