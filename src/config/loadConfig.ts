import * as consts from './consts.js';
import type { DbConfig } from '../db/types.js';
import type { ServerConfig } from '../types.js';
import type { GoogleConfig } from '../signin/types.js';
import type { Config, Environment, Range } from './types.js';

export function loadConfig(env: Environment): Config {
    const missing = consts.settingNames.filter((name) => !env[name]);
    if (missing.length > 0) {
        const names = missing.join(', ');
        const message = `Missing environment variables: ${names}. They are listed in .env.example`;
        throw new Error(message);
    }

    const db: DbConfig = {
        url: env.DATABASE_URL as string,
        connectTimeoutMs: wholeNumber(env, 'DATABASE_CONNECT_TIMEOUT_MS', consts.timeoutMsRange),
        queryTimeoutMs: wholeNumber(env, 'DATABASE_QUERY_TIMEOUT_MS', consts.timeoutMsRange),
    };
    const server: ServerConfig = {
        port: wholeNumber(env, 'PORT', consts.portRange),
    };
    const publicUrl = siteAddress(env, 'CROSSLY_PUBLIC_URL');
    const google = googleSettings(env);
    const config: Config = { server, db, publicUrl, google };

    return config;
}

function wholeNumber(env: Environment, name: string, range: Range): number {
    const value = Number(env[name]);
    if (!Number.isInteger(value) || value < range.min || value > range.max) {
        const expected = `a whole number from ${range.min} to ${range.max}`;
        const message = `${name} must be ${expected}, got "${env[name]}"`;
        throw new Error(message);
    }

    return value;
}

function siteAddress(env: Environment, name: string): URL {
    const value = env[name] as string;
    const address = URL.canParse(value) ? new URL(value) : undefined;
    if (!address || !consts.webProtocols.includes(address.protocol) || address.pathname !== '/') {
        const message = `${name} must be an http or https address without a path, got "${value}"`;
        throw new Error(message);
    }

    return address;
}

function googleSettings(env: Environment): GoogleConfig | undefined {
    const clientId = env.GOOGLE_CLIENT_ID;
    const clientSecret = env.GOOGLE_CLIENT_SECRET;
    if (!clientId && !clientSecret) {
        return undefined;
    }
    if (!clientId || !clientSecret) {
        const message = 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither';
        throw new Error(message);
    }

    return { clientId, clientSecret };
}
