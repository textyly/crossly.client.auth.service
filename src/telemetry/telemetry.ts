import type { IncomingMessage } from 'node:http';
import { NodeSDK } from '@opentelemetry/sdk-node';
import { healthPaths } from '../controllers/consts.js';
import { secretQueryParameters, untracedLayers } from './consts.js';
import { PgInstrumentation } from '@opentelemetry/instrumentation-pg';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici';
import { ConsoleInstrumentation } from '@opentelemetry/instrumentation-console';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { RuntimeNodeInstrumentation } from '@opentelemetry/instrumentation-runtime-node';

export class Telemetry {
    private readonly sdk: NodeSDK;

    public constructor() {
        const incomingOptions = {
            ignoreIncomingRequestHook: isHealthProbe,
            redactedQueryParamsServer: secretQueryParameters,
        };
        const incoming = new HttpInstrumentation(incomingOptions);
        const layersIgnored = { ignoreLayersType: untracedLayers };
        const routes = new ExpressInstrumentation(layersIgnored);
        const database = new PgInstrumentation();
        const outgoing = new UndiciInstrumentation();
        const logs = new ConsoleInstrumentation();
        const runtime = new RuntimeNodeInstrumentation();
        const instrumentations = [incoming, routes, database, outgoing, logs, runtime];

        const configuration = { instrumentations };
        this.sdk = new NodeSDK(configuration);
    }

    public start(): void {
        this.sdk.start();
        process.once('uncaughtException', this.reportCrash.bind(this));
    }

    public async stop(): Promise<void> {
        try {
            await this.sdk.shutdown();
        } catch (error) {
            console.error(`could not send the last telemetry: ${error}`);
        }
    }

    private async reportCrash(crash: Error): Promise<never> {
        console.error(crash);
        await this.stop();
        throw crash;
    }
}

function isHealthProbe(request: IncomingMessage): boolean {
    const probes: string[] = Object.values(healthPaths);

    return probes.includes(request.url ?? '');
}
