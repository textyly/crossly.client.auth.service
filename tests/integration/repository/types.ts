export interface TestDatabase {
    url: string;
    drop(): Promise<void>;
}
