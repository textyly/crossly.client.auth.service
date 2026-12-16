import type { QueryResult, QueryResultRow } from 'pg';

export interface AppliedMigration {
    name: string;
}

export type DbConfig = {
    url: string;
    connectTimeoutMs: number;
    queryTimeoutMs: number;
};

export interface IQueryRunner {
    query<Row extends QueryResultRow>(sql: string, values?: unknown[]): Promise<QueryResult<Row>>;
}

export interface IDatabase extends IQueryRunner {
    connect(): Promise<void>;
    runMigrations(): Promise<void>;
    transaction<Result>(work: (runner: IQueryRunner) => Promise<Result>): Promise<Result>;
    disconnect(): Promise<void>;
}
