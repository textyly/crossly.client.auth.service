export const tracedRoute = '/things/:id';

export const secretCode = 'one-time-secret-code';

export const secretState = 'one-time-secret-state';

export const tracedRequest = `/things/1?code=${secretCode}&state=${secretState}`;

export const handlingLine = 'handling a thing';

export const unreachableCollectorUrl = 'http://127.0.0.1:9';

export const incomingSpanKind = 2;

export const sendTimeoutMs = 1000;

export const tracedAppLimitMs = 8000;

export const crashMessage = 'the service fell over';

export const runtimeMetric = 'nodejs.eventloop.utilization';
