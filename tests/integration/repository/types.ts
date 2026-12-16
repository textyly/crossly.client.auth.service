export interface DatabaseFailure {
    code?: string;
}

export interface TestDatabase {
    url: string;
    drop(): Promise<void>;
}
