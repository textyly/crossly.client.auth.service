import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { json } from 'node:stream/consumers';
import type { ExportedPayload, ReceivedLog, ReceivedMetric, ReceivedSpan } from './types.js';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

export class CollectorMock {
    public readonly spans: ReceivedSpan[] = [];
    public readonly logs: ReceivedLog[] = [];
    public readonly metrics: ReceivedMetric[] = [];
    private readonly server: Server;

    public constructor() {
        this.server = createServer(this.receive.bind(this));
    }

    public async start(): Promise<string> {
        this.server.listen(0, '127.0.0.1');
        await once(this.server, 'listening');
        const { port } = this.server.address() as AddressInfo;

        return `http://127.0.0.1:${port}`;
    }

    public async stop(): Promise<void> {
        this.server.closeAllConnections();
        this.server.close();
        await once(this.server, 'close');
    }

    private async receive(request: IncomingMessage, response: ServerResponse): Promise<void> {
        const payload = await json(request) as ExportedPayload;

        this.keepSpans(payload);
        this.keepLogs(payload);
        this.keepMetrics(payload);
        response.end('{}');
    }

    private keepSpans(payload: ExportedPayload): void {
        for (const resource of payload.resourceSpans ?? []) {
            for (const scope of resource.scopeSpans) {
                this.spans.push(...scope.spans);
            }
        }
    }

    private keepLogs(payload: ExportedPayload): void {
        for (const resource of payload.resourceLogs ?? []) {
            for (const scope of resource.scopeLogs) {
                this.logs.push(...scope.logRecords);
            }
        }
    }

    private keepMetrics(payload: ExportedPayload): void {
        for (const resource of payload.resourceMetrics ?? []) {
            for (const scope of resource.scopeMetrics) {
                this.metrics.push(...scope.metrics);
            }
        }
    }
}
