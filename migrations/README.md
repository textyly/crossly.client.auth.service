# Database migrations

The files here build the database schema. The service applies the missing ones when it starts, before it listens. [`../src/db/migrationFiles.ts`](../src/db/migrationFiles.ts) finds them and [`../src/db/dbMigrator.ts`](../src/db/dbMigrator.ts) applies them.

- Files ending in `.sql` are applied in name order, so each name starts with the next number, written with four digits: `0002-what-it-does.sql`.
- Each file runs in one transaction, together with the row that records it in `schema_migrations`. If it fails, nothing of it stays and the service does not start.
- When several instances start at once, one migrates and the others wait.
- Migrations have their own connection, so the query time limit in the settings does not apply to them.

## Rules for this folder

- **Never edit or rename a file that was merged.** It already ran and will not run again. Add a new one.
- **Forward only.** There are no down migrations.
- **Add first, remove later.** While a new version starts, the previous one is still running against the same database. Add the new table or column in one release, and remove the old one in a later release.
- A statement that cannot run inside a transaction, such as `CREATE INDEX CONCURRENTLY`, will fail.
