# @textyly/crossly-client-auth-contracts

The TypeScript types of what the Crossly Auth API answers, so that the service and its clients agree on them. Apache-2.0.

## Use

```bash
npm install @textyly/crossly-client-auth-contracts
```

```ts
import type { AccountResponse } from '@textyly/crossly-client-auth-contracts';
```

The package is only types. It adds nothing at runtime.

## What each type is for

| Type | Answered by | Who reads it |
|---|---|---|
| `AccountResponse` | `POST /login`, `GET /me` | the editor: which account this browser is using |
| `ClientResponse` | `GET /client` | the other services, which keep their data by client ID. It never goes to a browser |

The `account` field of an `AccountResponse` is an `AccountType`: `guest`, or the name of an external provider. A new provider adds its name there.

## Change

1. Edit `src/index.ts`.
2. Raise the version in `package.json` in the same pull request.

Merging publishes it. Do not publish by hand. Source and API: [crossly.client.auth.service](https://github.com/textyly/crossly.client.auth.service).

## Rules for this folder

- Only what a client needs, and one type per thing. The client ID appears only in what the other services read, never in what the browser reads.
- No runtime code and no dependencies.
