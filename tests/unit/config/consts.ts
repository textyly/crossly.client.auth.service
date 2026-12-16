import type { Config } from '../../../src/config/types.js';

export const envExamplePath = '.env.example';

export const configEnvPath = 'deploy/config.env';

export const librarySettingPrefix = 'OTEL_';

export const optionalSettings = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'];

export const sampleConfig: Config = {
    server: { port: 8080 },
    db: {
        url: 'postgres://app:pw@db:5432/auth',
        connectTimeoutMs: 5000,
        queryTimeoutMs: 5000,
    },
    publicUrl: new URL('https://crossly.test'),
    google: { clientId: 'client-id', clientSecret: 'topsecret' },
};
