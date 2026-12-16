# Contributing

How code and documentation are written here. It is the same for people and AI assistants. A rule that matters to one folder only is in that folder's `README.md`.

## Code

- **No default values for settings in code.** Every setting comes from the environment, and a missing one stops the service at startup.
- **Startup only wires things together.** Each job gets its own named function or file.
- **One type for one thing.** What the API exchanges is typed in `contracts/` and used everywhere. Another service's answers are typed by that service's contracts package.
- **Simplest thing that works.** Add a layer, a library or a tool when there is a real need.
- **Forward only.** A problem in production is fixed with a new pull request. No rollbacks and no feature flags.
- **No secrets in git.** `.env` stays on your machine.

TypeScript uses ES modules, so relative imports end in `.js`.

## Implementation

How we implement code.

### 1. Code explains itself

**Strive for no comments.** When one seems needed, change the code until it is not:

- **Name things for what they mean**, so the line reads like a sentence.
- **Give a step its own function**, named after what it does, instead of announcing it above a block.
- **Give a number or string a named constant** when the value does not explain itself, with its unit: `timeoutMs`, not `timeout`.

**The exception** is a hack, a quick fix, or business logic too complex for names to carry. Such a comment says why, never what, fits on one line and starts with `HACK:` or `WHY:`:

```ts
// HACK: what forces this, and when it can be removed
// WHY: the business rule behind it
```

A longer explanation goes into the folder's `README.md`.

The `# syntax=` line in the `Dockerfile` and the version labels next to pinned actions are fine too.

### 2. Imports go from short to long

One import per line, the shortest line first. Import from a file only once; when the list of names gets long, take the file as one name: `import * as queries from './queries.js';`.

```ts
import { createApp } from './createApp.js';
import { logConfig } from './config/logConfig.js';
import { PostgresDatabase } from './db/postgresDatabase.js';
```

### 3. Name it, then pass it

Put a new object or a result in its own variable, then pass the variable. Do not create it inside the brackets of another call. Keep lines shorter and easier to understand.

Fine inside the brackets: a callback, `.bind(this)`, a call with no arguments such as `express.json()`, and plain strings and numbers.

```ts
const repository = new PostgresAuthRepository(database);
const callbackUrl = new URL(callbackPath, config.publicUrl);
const app = createApp(repository, config, provider);
```

### 4. Keep types, constants and queries apart from the logic

Each folder has its own:

- `types.ts` for types and interfaces
- `consts.ts` for constants
- `queries.ts` for SQL

Create a file only when there is something to put in it. A class with logic stays in its own file. Tests follow this too.

### 5. Write behavior as methods

In a class, write what it does as methods, not as arrow functions stored in properties. When you hand a method to someone else, bind it so it keeps its object. `.bind(this)` is fine inside the brackets of a call:

```ts
this.router.get('/', this.get.bind(this));
```

### 6. Prefer classes where they make sense

Use a class when code has something to hold or share: a connection, settings, or functions that keep passing the same values to each other, as `DbMigrator` does.

Keep a plain function when it takes its input, returns a result and holds nothing, such as `loadConfig` or `handleErrors`.

## Common changes

These touch several folders.

**Add a setting**
1. Name it in `src/config/consts.ts` and in the type of the part that uses it, then read and check it in [`src/config/`](src/config/README.md).
2. Add it to `.env.example` with a value that works for development.
3. If it is not secret, add it to `deploy/config.env`. If it is, hide it in `src/config/logConfig.ts`.
4. Expect it in `tests/unit/config/config.test.ts`. CI reads `deploy/config.env`, so a private setting is the only one to add in `.github/workflows/ci.yml`.

**Change what the API exchanges**
1. Edit `contracts/src/index.ts`.
2. Raise the version in `contracts/package.json` in the same pull request; CI refuses it otherwise. Merging publishes it.

**Change the database:** read [`migrations/`](migrations/README.md) first, then add a migration and change the SQL in `src/repository/`.

**Add or change a route:** see [`src/controllers/`](src/controllers/README.md).

## Before a pull request

- `npm test`, the unit tests, passes. It needs nothing running.
- For database changes, `npm run test:integration` passes too. It starts its own database, so Docker must be running.
- Every document and skill that your change affects is updated.
- The pull request goes to `main`, and every merge to `main` goes to production.

## Documentation

- **All documentation and skills stay up to date.** A change that makes any of them wrong fixes them in the same pull request, however far from the code they are.
- Each `README.md` describes its own folder and leads one level down, so a reader goes from the root to the code step by step. It may point to a neighbouring file, but does not describe it.
- Say where something is and why. The code says how.
- Do not write down what a file already shows (settings, versions) or the current state of something. Point to the file or give the command.
