# Tests

Mocha and chai.

One question decides where a test goes: does it need something running? No: it is a unit test. Yes: it is an integration test.

| Kind | Folder | What it covers | Needs | Command |
|---|---|---|---|---|
| Unit | `unit/` | one class or function at a time, the HTTP API with mocks for the database and for Google, what the telemetry records, that the setting names agree across the files that list them, and that the links in the documentation work | nothing | `npm test` |
| Integration | `integration/repository/` | the database side: the migrations, the connection, transactions and the SQL, against a real Postgres | Docker running | `npm run test:integration` |
| Integration | `integration/full/` | a whole journey through the API against a real Postgres, with a mock for Google | Docker running | `npm run test:integration` |
| Smoke | in [`../.github/workflows/`](../.github/workflows/README.md) | the built image, started and called | GitHub | runs on every pull request |

Inside `unit/` and `integration/`, a folder per part of the service, and `full/` for the whole service. `mocks/` holds the mocks the tests share.

Nothing talks to Google itself.

To compile everything without running it, see "Build it first" in [`../README.md`](../README.md).

## Integration tests

`npm run test:integration` starts the `test-database` from [`../compose.yaml`](../compose.yaml) and reads its address from `.env.test`. CI does the same. The database keeps nothing: every test creates its own and drops it afterwards.

To use another Postgres server, set `TEST_DATABASE_URL`. Its user must be allowed to create databases. A value in your shell wins over `.env.test`.

## Debugging in VS Code

Choose one in **Run and Debug** and press **F5**. Each installs the packages and compiles first, and there is no time limit while you stop at breakpoints.

| Configuration | Runs | Starts the test database |
|---|---|---|
| Debug Unit Tests | `unit/` | no |
| Debug Integration Tests | `integration/` | yes |
| Debug All Tests | both | yes |
| Debug Current Test File | the test file that is open | yes |

To run a single test, change its `it(` to `it.only(` while you work.

## Rules for this folder

- A test never depends on what another test left behind.
