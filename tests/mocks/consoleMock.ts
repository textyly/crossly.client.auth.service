export class ConsoleMock {
    public readonly errors: string[] = [];
    private readonly original = console.error;

    public start(): void {
        console.error = this.keep.bind(this);
    }

    public stop(): void {
        console.error = this.original;
    }

    private keep(line: unknown): void {
        this.errors.push(String(line));
    }
}
