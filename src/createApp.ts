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
import { ClientController } from './controllers/clientController.js';
import { AccountController } from './controllers/accountController.js';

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
    const signInManager = new SignInManager(repository);
    const signIns = new SignInStore(repository, secure, authPath);
    const accountController = new AccountController(sessionManager, signInManager, cookies, signIns, publicUrl, sameOrigin, provider);
    app.use(authPath, accountController.router);

    const clientController = new ClientController(sessionManager, cookies);
    app.use(authPath, clientController.router);
    app.use(handleErrors);

    return app;
}
