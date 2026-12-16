export const temporaryFolderPrefix = 'migrations-';

export const removeFolder = { recursive: true, force: true };

export const unreachableDatabaseUrl = 'postgres://nobody@localhost:1/missing';

export const databaseTimeouts = { connectTimeoutMs: 5000, queryTimeoutMs: 10000 };

export const missingDatabaseUrl =
    'TEST_DATABASE_URL is not set. Point it at a Postgres server whose user may create databases, '
    + 'as .env.test does for npm run test:integration';

export const testPoolTimeouts = { connectionTimeoutMillis: 5000, query_timeout: 10000 };
