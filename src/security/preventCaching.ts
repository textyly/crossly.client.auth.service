import { cacheHeader, neverStored } from './consts.js';
import type { NextFunction, Request, Response } from 'express';

export function preventCaching(_req: Request, res: Response, next: NextFunction): void {
    res.set(cacheHeader, neverStored);
    next();
}
