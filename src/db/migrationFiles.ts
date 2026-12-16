import { join } from 'node:path';
import { readdir, readFile } from 'node:fs/promises';

export class MigrationFiles {
    public constructor(private readonly folder: string) {}

    public async list(): Promise<string[]> {
        const entries = await readdir(this.folder);
        return entries.filter((entry) => entry.endsWith('.sql')).sort();
    }

    public async read(file: string): Promise<string> {
        const path = join(this.folder, file);
        return readFile(path, 'utf8');
    }
}
