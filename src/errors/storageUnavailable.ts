export class StorageUnavailable extends Error {
    public constructor(public readonly reason: unknown) {
        super('the database cannot be used right now');
    }
}
