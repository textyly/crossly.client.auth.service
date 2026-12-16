import pg from 'pg';
import { join } from 'node:path';
import * as queries from './queries.js';
import { DbMigrator } from './dbMigrator.js';
import { MigrationFiles } from './migrationFiles.js';
import type { QueryResult, QueryResultRow } from 'pg';
import { migrationsFolder, unavailableStates } from './consts.js';
import type { DbConfig, IDatabase, IQueryRunner } from './types.js';
import { StorageUnavailable } from '../errors/storageUnavailable.js';

export class PostgresDatabase implements IDatabase {
    private readonly pool: pg.Pool;

    public constructor(private readonly config: DbConfig) {
        const options = {
            connectionString: config.url,
            connectionTimeoutMillis: config.connectTimeoutMs,
            query_timeout: config.queryTimeoutMs,
        };
        this.pool = new pg.Pool(options);
        this.pool.on('error', this.logLostConnection.bind(this));
    }

    public async connect(): Promise<void> {
        console.log(`connecting to database...`);

        const client = await this.pool.connect();
        client.release();
    }

    public async runMigrations(): Promise<void> {
        console.log(`applying migrations to database...`);

        const root = process.cwd();
        const folder = join(root, migrationsFolder);
        const files = new MigrationFiles(folder);
        const client = await this.openMigrationConnection();
        try {
            const migrator = new DbMigrator(client, files);
            const applied = await migrator.runMigrations();
            for (const name of applied) {
                console.log(`applied migration ${name}`);
            }
        } finally {
            await client.end();
        }

        console.log(`all migrations have been applied to database`);
    }

    public async query<Row extends QueryResultRow>(sql: string, values?: unknown[]): Promise<QueryResult<Row>> {
        try {
            return await this.pool.query<Row>(sql, values);
        } catch (error) {
            throw this.describe(error);
        }
    }

    public async transaction<Result>(work: (runner: IQueryRunner) => Promise<Result>): Promise<Result> {
        const client = await this.openPooledConnection();
        try {
            await client.query(queries.beginTransaction);
            const result = await work(client);
            await client.query(queries.commitTransaction);
            client.release();

            return result;
        } catch (error) {
            await client.query(queries.rollbackTransaction).then(
                () => client.release(),
                () => client.release(true),
            );
            throw this.describe(error);
        }
    }

    public async disconnect(): Promise<void> {
        console.log('closing db pool...');
        await this.pool.end();
    }

    private async openPooledConnection(): Promise<pg.PoolClient> {
        try {
            return await this.pool.connect();
        } catch (error) {
            throw this.describe(error);
        }
    }

    private describe(error: unknown): unknown {
        return this.isUnavailable(error) ? new StorageUnavailable(error) : error;
    }

    private async openMigrationConnection(): Promise<pg.Client> {
        const options = {
            connectionString: this.config.url,
            connectionTimeoutMillis: this.config.connectTimeoutMs,
        };
        const client = new pg.Client(options);
        await client.connect();

        return client;
    }

    private isUnavailable(error: unknown): boolean {
        if (!(error instanceof pg.DatabaseError)) {
            return true;
        }

        const state = error.code ?? '';
        return unavailableStates.some((prefix) => state.startsWith(prefix));
    }

    private logLostConnection(error: Error): void {
        console.error(`lost a database connection: ${error.message}`);
    }
}
