import type { Config } from './types.js';
import { hiddenSecret } from './consts.js';

export function logConfig(config: Config): void {
    const url = hidePassword(config.db.url);
    const db = { ...config.db, url };
    const google = config.google && { ...config.google, clientSecret: hiddenSecret };
    const printable = { ...config, db, google };
    const line = JSON.stringify(printable);

    console.log(`config: ${line}`);
}

function hidePassword(address: string): string {
    if (!URL.canParse(address)) {
        return hiddenSecret;
    }

    const { protocol, username, host, pathname } = new URL(address);
    return `${protocol}//${username}:${hiddenSecret}@${host}${pathname}`;
}
