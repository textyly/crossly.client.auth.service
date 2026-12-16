import type { ClientBase } from 'pg';
import * as queries from './queries.js';
import { migrationLockKey } from './consts.js';
import type { AppliedMigration } from './types.js';
import type { MigrationFiles } from './migrationFiles.js';

export class DbMigrator {
    public constructor(
        private readonly client: ClientBase,
        private readonly files: MigrationFiles,
    ) {}

    public async runMigrations(): Promise<string[]> {
        await this.lockDb();
        try {
            return await this.applyPendingMigrations();
        } finally {
            await this.unlockDb();
        }
    }

    private async lockDb(): Promise<void> {
        const values = [migrationLockKey];
        await this.client.query(queries.lockMigrations, values);
    }

    private async unlockDb(): Promise<void> {
        const values = [migrationLockKey];
        await this.client.query(queries.unlockMigrations, values);
    }

    private async applyPendingMigrations(): Promise<string[]> {
        const pending = await this.findPendingMigrations();
        for (const file of pending) {
            await this.applyMigration(file);
        }

        return pending;
    }

    private async findPendingMigrations(): Promise<string[]> {
        await this.client.query(queries.createLedger);
        const { rows } = await this.client.query<AppliedMigration>(queries.selectApplied);
        const names = rows.map((row) => row.name);
        const applied = new Set(names);

        const available = await this.files.list();
        return available.filter((file) => !applied.has(file));
    }

    private async applyMigration(file: string): Promise<void> {
        const sql = await this.files.read(file);

        await this.client.query(queries.beginTransaction);
        try {
            const values = [file];
            await this.client.query(sql);
            await this.client.query(queries.recordApplied, values);
            await this.client.query(queries.commitTransaction);
        } catch (error) {
            await this.client.query(queries.rollbackTransaction);
            throw error;
        }
    }
}
