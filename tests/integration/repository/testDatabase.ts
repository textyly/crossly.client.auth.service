import pg from 'pg';
import { randomUUID } from 'node:crypto';
import type { TestDatabase } from './types.js';
import { createDatabase, dropDatabase } from './queries.js';
import { missingDatabaseUrl, testPoolTimeouts } from './consts.js';

export async function createTestDatabase(): Promise<TestDatabase> {
    const id = randomUUID().replace(/-/g, '');
    const name = `test_${id}`;
    const create = createDatabase(name);
    const drop = dropDatabase(name);
    await onServer(create);

    const server = serverUrl();
    const url = new URL(server);
    url.pathname = `/${name}`;

    return {
        url: url.toString(),
        drop: () => onServer(drop),
    };
}

export function createPool(url: string): pg.Pool {
    const options = { connectionString: url, ...testPoolTimeouts };
    return new pg.Pool(options);
}

function serverUrl(): string {
    const url = process.env.TEST_DATABASE_URL;
    if (!url) {
        throw new Error(missingDatabaseUrl);
    }

    return url;
}

async function onServer(sql: string): Promise<void> {
    const options = { connectionString: serverUrl() };
    const client = new pg.Client(options);
    await client.connect();
    try {
        await client.query(sql);
    } finally {
        await client.end();
    }
}
