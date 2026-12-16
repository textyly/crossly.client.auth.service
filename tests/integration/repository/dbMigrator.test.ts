import type pg from 'pg';
import { expect } from 'chai';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as consts from './consts.js';
import * as queries from './queries.js';
import type { TestDatabase } from './types.js';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { DbMigrator } from '../../../src/db/dbMigrator.js';
import { MigrationFiles } from '../../../src/db/migrationFiles.js';
import { createPool, createTestDatabase } from './testDatabase.js';

describe('DbMigrator', () => {
    let database: TestDatabase;
    let directory: string;
    const pools: pg.Pool[] = [];

    function newPool(): pg.Pool {
        const pool = createPool(database.url);
        pools.push(pool);
        return pool;
    }

    async function migration(name: string, sql: string): Promise<void> {
        const path = join(directory, name);
        await writeFile(path, sql);
    }

    async function migrate(pool: pg.Pool): Promise<string[]> {
        const files = new MigrationFiles(directory);
        const client = await pool.connect();
        try {
            const migrator = new DbMigrator(client, files);
            return await migrator.runMigrations();
        } finally {
            client.release();
        }
    }

    async function ledger(pool: pg.Pool): Promise<string[]> {
        const { rows } = await pool.query<{ name: string }>(queries.selectLedger);
        return rows.map((row) => row.name);
    }

    beforeEach(async () => {
        database = await createTestDatabase();
        const temporary = tmpdir();
        const prefix = join(temporary, consts.temporaryFolderPrefix);
        directory = await mkdtemp(prefix);
    });

    afterEach(async () => {
        const closing = pools.splice(0).map((pool) => pool.end());
        await Promise.all(closing);
        await database.drop();
        await rm(directory, consts.removeFolder);
    });

    it('applies the files in name order and records each one', async () => {
        await migration('0010-tenth.sql', "INSERT INTO steps (name) VALUES ('tenth');");
        await migration('0002-second.sql', "INSERT INTO steps (name) VALUES ('second');");
        await migration('0001-first.sql', 'CREATE TABLE steps (id SERIAL, name TEXT NOT NULL);');
        await migration('notes.txt', 'not a migration');
        const pool = newPool();

        const applied = await migrate(pool);

        const expectedFiles = ['0001-first.sql', '0002-second.sql', '0010-tenth.sql'];
        const expectedSteps = ['second', 'tenth'];
        const recorded = await ledger(pool);
        const { rows } = await pool.query<{ name: string }>(queries.selectSteps);
        const steps = rows.map((row) => row.name);
        expect(applied).to.deep.equal(expectedFiles);
        expect(recorded).to.deep.equal(applied);
        expect(steps).to.deep.equal(expectedSteps);
    });

    it('applies nothing on a second run', async () => {
        await migration('0001-first.sql', 'CREATE TABLE things (id INT);');
        const pool = newPool();
        await migrate(pool);

        const applied = await migrate(pool);

        const recorded = await ledger(pool);
        const nothing: string[] = [];
        const expected = ['0001-first.sql'];
        expect(applied).to.deep.equal(nothing);
        expect(recorded).to.deep.equal(expected);
    });

    it('applies each migration exactly once when five instances start at the same time', async () => {
        await migration('0001-slow.sql', 'SELECT pg_sleep(0.5); CREATE TABLE once (id INT);');
        await migration('0002-more.sql', 'CREATE TABLE twice (id INT);');
        const instances = [1, 2, 3, 4, 5];
        const startInstance = () => {
            const pool = newPool();
            return migrate(pool);
        };
        const running = instances.map(startInstance);

        const results = await Promise.all(running);

        const applied = results.flat().sort();
        const observer = newPool();
        const recorded = await ledger(observer);
        const expected = ['0001-slow.sql', '0002-more.sql'];
        expect(applied).to.deep.equal(expected);
        expect(recorded).to.deep.equal(expected);
    });

    it('rolls back a failing migration and records nothing for it', async () => {
        await migration('0001-first.sql', 'CREATE TABLE first (id INT);');
        await migration('0002-broken.sql', 'CREATE TABLE half (id INT); SELECT * FROM missing_table;');
        const pool = newPool();

        const failure = await migrate(pool).catch((error: unknown) => error);

        const recorded = await ledger(pool);
        const expected = ['0001-first.sql'];
        const { rows } = await pool.query(queries.selectHalfTable);
        expect(failure).to.be.instanceOf(Error);
        expect(recorded).to.deep.equal(expected);
        expect(rows[0].half).to.equal(null);
    });

    it('keeps a migration only if its ledger row is saved too', async () => {
        await migration('0001-unrecordable.sql', queries.refuseLedgerRows);
        const pool = newPool();

        await migrate(pool).catch(() => undefined);

        const recorded = await ledger(pool);
        const nothing: string[] = [];
        const { rows } = await pool.query(queries.selectMadeTable);
        expect(recorded).to.deep.equal(nothing);
        expect(rows[0].made).to.equal(null);
    });

    it('after a failure is fixed, another instance applies only what is missing', async () => {
        await migration('0001-first.sql', 'CREATE TABLE first (id INT);');
        await migration('0002-second.sql', 'SELECT * FROM missing_table;');
        const failing = newPool();
        await migrate(failing).catch(() => undefined);
        await migration('0002-second.sql', 'CREATE TABLE second (id INT);');
        const other = newPool();

        const applied = await migrate(other);

        const recorded = await ledger(failing);
        const expectedApplied = ['0002-second.sql'];
        const expectedRecorded = ['0001-first.sql', '0002-second.sql'];
        expect(applied).to.deep.equal(expectedApplied);
        expect(recorded).to.deep.equal(expectedRecorded);
    });
});
