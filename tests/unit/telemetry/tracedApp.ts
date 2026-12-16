import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { telemetry } from '../../../src/telemetry/start.js';
import express, { type Request, type Response } from 'express';
import { healthPaths } from '../../../src/controllers/consts.js';
import { handlingLine, tracedRequest, tracedRoute } from './consts.js';

const app = express();
app.get(healthPaths.health, answer);
app.get(tracedRoute, handle);

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

await call(healthPaths.health);
await call(tracedRequest);

server.closeAllConnections();
server.close();
await telemetry.stop();

function answer(_req: Request, res: Response): void {
    res.end();
}

function handle(_req: Request, res: Response): void {
    console.log(handlingLine);
    res.end();
}

async function call(path: string): Promise<void> {
    const response = await fetch(`http://127.0.0.1:${port}${path}`);
    await response.text();
}
