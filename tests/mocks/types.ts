export type ReceivedSpan = { name: string; kind: number; traceId: string };

export type ReceivedLog = { body: { stringValue?: string }; traceId?: string };

export type ReceivedMetric = { name: string };

export type ExportedPayload = {
    resourceSpans?: { scopeSpans: { spans: ReceivedSpan[] }[] }[];
    resourceLogs?: { scopeLogs: { logRecords: ReceivedLog[] }[] }[];
    resourceMetrics?: { scopeMetrics: { metrics: ReceivedMetric[] }[] }[];
};
