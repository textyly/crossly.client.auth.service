export const lockMigrations = 'SELECT pg_advisory_lock($1)';

export const unlockMigrations = 'SELECT pg_advisory_unlock($1)';

export const createLedger = `CREATE TABLE IF NOT EXISTS schema_migrations (
    name       TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;

export const selectApplied = 'SELECT name FROM schema_migrations';

export const recordApplied = 'INSERT INTO schema_migrations (name) VALUES ($1)';

export const beginTransaction = 'BEGIN';

export const commitTransaction = 'COMMIT';

export const rollbackTransaction = 'ROLLBACK';
