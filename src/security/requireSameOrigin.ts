import { foreignOrigin } from './consts.js';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

export function requireSameOrigin(publicUrl: URL): RequestHandler {
    return (req: Request, res: Response, next: NextFunction): void => {
        const origin = req.get('origin');
        if (origin && origin !== publicUrl.origin) {
            res.status(403).json(foreignOrigin);
            return;
        }

        next();
    };
}
