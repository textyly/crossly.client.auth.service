# Crossly Auth

Tells Crossly who each browser belongs to. Everyone starts as a guest without signing up, and can sign in with Google to keep their work across devices. It is one of the Crossly services.

It keeps clients and sessions in its own Postgres database. The other services ask it whose session a request carries.

## Build it first

After cloning, open this folder itself in VS Code (not a folder above it) and press **Ctrl+Shift+B**. In a terminal it is:

```
npm run build:all
```

It installs the packages and compiles the service, the contracts and the tests, so type errors show in the **Problems** panel. It needs Node 26, the version CI and the image use, not Docker. If VS Code still underlines imports afterwards, run **Developer: Reload Window**.

## Run it

You also need Docker running.

```
npm start
```

In VS Code, press **F5** instead. F5 runs the configuration selected in the **Run and Debug** panel, so choose "Debug App" there if another one is selected. Breakpoints work in the `.ts` files.

Both do these first, by themselves:

- copy `.env.example` to `.env`, unless you already have a `.env`
- start what the service needs from `compose.yaml`: today its database, on port 25001
- install the packages and build

`http://localhost:5001/health` answers when the service is up. Guests work at once, see [`src/controllers/`](src/controllers/README.md).

To stop what was started, run `docker compose stop`. To delete it with its data, run `docker compose down -v`.

## Sign in with Google

Guests need no setup. For Google sign-in, create an OAuth client in Google's console, register `http://localhost:5001/api/v1/auth/callback/google` as its redirect address, and put its ID and secret in `.env`. Without them, sign-in answers 503.

## Settings

Everything that can be configured comes from environment variables. Change the values here:

| Values for | Where |
|---|---|
| your machine | `.env`, created from [`.env.example`](.env.example) on the first start |
| production | [`deploy/config.env`](deploy/config.env), plus a Secret for what is private ([`deploy/`](deploy/README.md)) |

Telemetry is switched off until you turn it on: on your machine see [`src/telemetry/`](src/telemetry/README.md), in a cluster see [`deploy/`](deploy/README.md).

How settings are read, and every place that supplies them, is in [`src/config/`](src/config/README.md). To add one, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Where to look

| Folder | What is there |
|---|---|
| [`src/`](src/README.md) | the service's code and its API |
| [`tests/`](tests/README.md) | the tests |
| [`migrations/`](migrations/README.md) | the database schema |
| [`contracts/`](contracts/README.md) | the types that clients of the API use |
| [`deploy/`](deploy/README.md) | how it is deployed to Kubernetes |
| [`.github/workflows/`](.github/workflows/README.md) | what CI checks and publishes |

To change something, read [CONTRIBUTING.md](CONTRIBUTING.md). What is still to be done is in [PLAN.md](PLAN.md).

## License

[Apache-2.0](LICENSE)
