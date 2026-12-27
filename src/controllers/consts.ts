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

export const callbackPath = `${authPath}/callback/google`;

export const sessionErrors = {
    missing: { error: 'no session' },
    invalid: { error: 'invalid or expired session' },
};

export const signInNotConfigured = { error: 'sign-in is not configured' };

export const attemptRandomBytes = 32;

export const signInParameter = 'signIn';

export const signInFailed = 'failed';
