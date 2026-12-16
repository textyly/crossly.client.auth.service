import type { DbConfig } from '../db/types.js';
import type { ServerConfig } from '../types.js';
import type { GoogleConfig } from '../signin/types.js';

export type Config = {
    server: ServerConfig;
    db: DbConfig;
    publicUrl: URL;
    google?: GoogleConfig;
};

export type Environment = Record<string, string | undefined>;

export type Range = {
    min: number;
    max: number;
};
