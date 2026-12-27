import type { Request, Response } from 'express';

export interface IReadiness {
    ready(): Promise<boolean>;
}

export interface IPublicAccountController {
    login(req: Request, res: Response): Promise<void>;
    loginWithProvider(req: Request, res: Response): Promise<void>;
    callback(req: Request, res: Response): Promise<void>;
    logout(req: Request, res: Response): Promise<void>;
    me(req: Request, res: Response): Promise<void>;
}

export interface IInternalValidationController {
    getClientId(req: Request, res: Response): Promise<void>;
}
