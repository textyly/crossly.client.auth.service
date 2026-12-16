import cookieParser from 'cookie-parser';
import type { AppSettings } from './types.js';
import express, { type Express } from 'express';
import { authPath } from './controllers/consts.js';
import { SignInStore } from './signin/signInStore.js';
import { handleErrors } from './errors/handleErrors.js';
import type { IIdentityProvider } from './signin/types.js';
import { SignInManager } from './managers/signInManager.js';
import type { IAuthRepository } from './repository/types.js';
import { preventCaching } from './security/preventCaching.js';
import { SessionCookies } from './sessions/sessionCookies.js';
import { SessionManager } from './managers/sessionManager.js';
import { requireSameOrigin } from './security/requireSameOrigin.js';
import { HealthController } from './controllers/healthController.js';
import { SignInController } from './controllers/signInController.js';
import { SessionController } from './controllers/sessionController.js';

export function createApp(repository: IAuthRepository, settings: AppSettings, provider?: IIdentityProvider): Express {
    const app = express();
    const { publicUrl } = settings;

    app.use(cookieParser());
    app.use(authPath, preventCaching);

    const healthController = new HealthController(repository);
    app.use(healthController.router);

    const secure = publicUrl.protocol === 'https:';
    const cookies = new SessionCookies(secure);
    const sameOrigin = requireSameOrigin(publicUrl);

    const sessionManager = new SessionManager(repository);
    const sessionController = new SessionController(sessionManager, cookies, sameOrigin);
    app.use(authPath, sessionController.router);

    const signInManager = new SignInManager(repository);
    const signIns = new SignInStore(repository, secure, authPath);
    const signInController = new SignInController(signInManager, cookies, signIns, publicUrl, sameOrigin, provider);
    app.use(authPath, signInController.router);
    app.use(handleErrors);

    return app;
}
