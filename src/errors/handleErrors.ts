import { errorAnswers } from './consts.js';
import type { FailureWithStatus } from './types.js';
import { StorageUnavailable } from './storageUnavailable.js';
import type { NextFunction, Request, Response } from 'express';

export function handleErrors(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
    const { status } = error as FailureWithStatus;
    if (isClientError(status)) {
        res.status(status).json(errorAnswers.badRequest);
        return;
    }

    if (error instanceof StorageUnavailable) {
        console.error(`${error.message}: ${error.reason}`);
        res.status(503).json(errorAnswers.unavailable);
        return;
    }

    console.error(error);
    res.status(500).json(errorAnswers.internal);
}

function isClientError(status: unknown): status is number {
    return typeof status === 'number' && status >= 400 && status < 500;
}
