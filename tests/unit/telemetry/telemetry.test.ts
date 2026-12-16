import { expect } from 'chai';
import { promisify } from 'node:util';
import * as consts from './consts.js';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { CollectorMock } from '../../mocks/collectorMock.js';
import type { ReceivedLog, ReceivedMetric, ReceivedSpan } from '../../mocks/types.js';

const run = promisify(execFile);

describe('telemetry', () => {
    it('names a request by its route and gives its log line the same trace ID', async () => {
        const collector = new CollectorMock();
        const url = await collector.start();

        await runApp('./tracedApp.js', url);
        await collector.stop();

        const incoming = collector.spans.filter(isIncoming);
        const line = collector.logs.find(isHandlingLine);
        const names = incoming.map(nameOf);
        expect(names).to.deep.equal([`GET ${consts.tracedRoute}`]);
        expect(line?.traceId).to.equal(incoming[0].traceId);
        const measured = collector.metrics.map(nameOf);
        expect(measured).to.include(consts.runtimeMetric);
    });

    it('never records the one-time code or state of an incoming sign-in', async () => {
        const collector = new CollectorMock();
        const url = await collector.start();

        await runApp('./tracedApp.js', url);
        await collector.stop();

        const incoming = collector.spans.filter(isIncoming);
        const recorded = JSON.stringify(incoming);
        expect(recorded).to.include('REDACTED');
        expect(recorded).not.to.include(consts.secretCode);
        expect(recorded).not.to.include(consts.secretState);
    });

    it('lets the service stop cleanly when no collector answers', async () => {
        await runApp('./tracedApp.js', consts.unreachableCollectorUrl);
    });

    it('sends the reason of a crash before the process ends', async () => {
        const collector = new CollectorMock();
        const url = await collector.start();

        const crash = await runApp('./crashingApp.js', url).then(() => undefined, asCrash);
        await collector.stop();

        expect(crash?.code).to.equal(1);
        expect(collector.logs.some(isCrashLine)).to.equal(true);
    });
});

async function runApp(file: string, collectorUrl: string): Promise<void> {
    const startUrl = new URL('../../../src/telemetry/start.js', import.meta.url);
    const appUrl = new URL(file, import.meta.url);
    const appPath = fileURLToPath(appUrl);
    const env: NodeJS.ProcessEnv = {
        ...process.env,
        OTEL_EXPORTER_OTLP_ENDPOINT: collectorUrl,
        OTEL_EXPORTER_OTLP_PROTOCOL: 'http/json',
        OTEL_EXPORTER_OTLP_TIMEOUT: `${consts.sendTimeoutMs}`,
    };
    delete env.OTEL_SDK_DISABLED;

    const args = ['--import', startUrl.href, appPath];
    const options = { env, timeout: consts.tracedAppLimitMs };
    await run(process.execPath, args, options);
}

function asCrash(error: unknown): { code: number } {
    return error as { code: number };
}

function isCrashLine(log: ReceivedLog): boolean {
    return log.body.stringValue?.includes(consts.crashMessage) ?? false;
}

function isIncoming(span: ReceivedSpan): boolean {
    return span.kind === consts.incomingSpanKind;
}

function nameOf(recorded: ReceivedSpan | ReceivedMetric): string {
    return recorded.name;
}

function isHandlingLine(log: ReceivedLog): boolean {
    return log.body.stringValue === consts.handlingLine;
}
