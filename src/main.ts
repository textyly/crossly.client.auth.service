import { once } from 'node:events';
import { createApp } from './createApp.js';
import { telemetry } from './telemetry/start.js';
import { logConfig } from './config/logConfig.js';
import { loadConfig } from './config/loadConfig.js';
import { callbackPath } from './controllers/consts.js';
import { GoogleProvider } from './signin/googleProvider.js';
import { PostgresDatabase } from './db/postgresDatabase.js';
import { PostgresAuthRepository } from './repository/postgresAuthRepository.js';

console.log(`bootstrapping the service...`);

const config = loadConfig(process.env);
logConfig(config);

const database = new PostgresDatabase(config.db);
await database.connect();
await database.runMigrations();

const repository = new PostgresAuthRepository(database);
const callbackUrl = new URL(callbackPath, config.publicUrl);
const provider = config.google && new GoogleProvider(config.google, callbackUrl);
const app = createApp(repository, config, provider);

const server = app.listen(config.server.port);
await once(server, 'listening');
console.log(`listening on port ${config.server.port}`);

process.once('SIGTERM', shutDown);
async function shutDown(): Promise<void> {
    console.log('shutting down...');

    console.log(`stopping http server...`);
    server.close();
    await once(server, 'close');

    await database.disconnect();
    await telemetry.stop();
}

console.log(`bootstrapping has done.`);
