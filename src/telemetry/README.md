# Telemetry

Sends traces, metrics and logs with OpenTelemetry to whatever collector the settings name. No other code in `src/` knows about it, except that `main.ts` stops it last, so that the final lines are sent.

| File | What it is for |
|---|---|
| `start.ts` | loaded with `node --import`, before the service, so that the libraries can be instrumented as they load |
| `telemetry.ts` | what is recorded |
| `consts.ts` | what needs a loader hook, and what is left out |

## Rules for this folder

- Everything printed with `console` is sent, so never print a secret or personal data.
- Queries are recorded with their placeholders, never their values. Keep it that way.
- The one-time code and state of a sign-in are removed from recorded addresses.

## Settings

OpenTelemetry reads its own [standard variables](https://opentelemetry.io/docs/specs/otel/configuration/sdk-environment-variables/).

| Where | What is set |
|---|---|
| your machine | `OTEL_SDK_DISABLED=true` in `.env`: nothing is sent |
| the image in a cluster | off in [`../../deploy/config.env`](../../deploy/config.env); how a cluster turns it on is in [`../../deploy/`](../../deploy/README.md) |

To send from your machine, replace `OTEL_SDK_DISABLED=true` in `.env` with `OTEL_SERVICE_NAME` and `OTEL_EXPORTER_OTLP_ENDPOINT`.

Keep `OTEL_EXPORTER_OTLP_TIMEOUT` short: it is also how long stopping waits for a collector that does not answer.
