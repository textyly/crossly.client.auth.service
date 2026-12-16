import { googleProviderName } from '../signin/consts.js';

export const healthPaths = {
    health: '/health',
    ready: '/ready',
};

export const healthAnswers = {
    healthy: { status: 'ok' },
    ready: { status: 'ready' },
    notReady: { status: 'not ready' },
};

export const authPath = '/api/v1/auth';

export const loginRoute = `/login/${googleProviderName}`;

export const callbackRoute = `/callback/${googleProviderName}`;

export const callbackPath = `${authPath}${callbackRoute}`;

export const sessionErrors = {
    missing: { error: 'no session' },
    invalid: { error: 'invalid or expired session' },
};

export const signInNotConfigured = { error: 'sign-in is not configured' };

export const noSignInWaiting = { error: 'there is no sign-in waiting to be confirmed' };

export const alreadySignedIn = { error: 'already signed in' };

export const attemptRandomBytes = 32;

export const signInParameter = 'signIn';

export const signInFailed = 'failed';
