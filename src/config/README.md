# Settings

`loadConfig.ts` is the only code of ours that reads settings. Names starting with `OTEL_` belong to OpenTelemetry, which reads them itself (see [`../telemetry/`](../telemetry/README.md)). `src/main.ts` passes it `process.env`; it checks every value and stops the service when one is missing or wrong. It never opens a file: whatever starts the service fills the environment. The names of the settings are listed in `consts.ts`, and `logConfig.ts` prints their values at startup.

`CROSSLY_PUBLIC_URL` is the address people use in the browser. The redirect addresses, the check that refuses other sites and whether cookies need HTTPS all follow from it.

The two Google settings are the only optional ones: give both or neither.

## Where the values come from

| Where the service runs | Source |
|---|---|
| Debugging with F5 ("Debug App") | VS Code loads `.env`, set by `envFile` in `.vscode/launch.json`; the file is created first when it is missing |
| `npm start` | Node loads `.env`, set by `--env-file-if-exists` in `package.json` |
| Unit tests | none: the tests pass values or use mocks |
| Integration tests | only `TEST_DATABASE_URL`, from `.env.test` or your shell |
| Docker | the image has no settings; pass them with `-e` or `--env-file` |
| GitHub CI | the smoke test reads `deploy/config.env` and adds a throwaway `DATABASE_URL`; the integration tests get `TEST_DATABASE_URL` |
| Kubernetes | `deploy/config.env` becomes a ConfigMap, and a Secret adds what is private |

The names, with values for development, are in `.env.example`; copy it to `.env`.

Inside a container `localhost` is the container itself, so the addresses in your `.env` do not work there.

## Rules for this folder

- No default values: a missing setting stops the service at startup.
- A secret is never printed. `logConfig.ts` prints every setting it is not told to hide.
- No other code in `src/` touches `process.env`; it gets the values passed in.
- To add a setting, follow "Add a setting" in [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md).
