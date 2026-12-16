# The service's code

## How a request travels

```
telemetry/        starts first, and records what the rest does
main.ts           reads the settings, connects the database, starts the server and shuts it down
createApp.ts      puts the pieces together into the HTTP application
  security/       refuses other sites, forbids caching, makes and hashes secret ids
  controllers/    HTTP: which route does what
  managers/       the decisions: who becomes a guest, what signing in and out does
  signin/         asks Google who someone is, and remembers a sign-in that is under way
  sessions/       the session cookie and how long a session lives
  repository/     the SQL
errors/           turns an unexpected failure into a clean response
```

The routes and their responses are in [`controllers/`](controllers/README.md).

## Around the request path

| File | What it is for |
|---|---|
| [`config/`](config/README.md) | the settings: what reads them and where they come from |
| [`telemetry/`](telemetry/README.md) | traces, metrics and logs: what is recorded and where it is sent |
| `db/` | the Postgres database: connects, applies the migrations before the server listens, runs the queries and transactions |

## Rules for this folder

- `createApp` builds the application without starting it or touching a database, so tests can run it with mocks.
- A layer talks to the next one through an interface, declared in its `types.ts`.
- SQL lives only in `repository/`, `db/` and `migrations/`.
- A session id or sign-in id is stored only as a hash, and never logged.
