# Routes

Where each path is mounted is in [`../createApp.ts`](../createApp.ts); the controller only adds what comes after it.

## Sessions: `sessionController.ts`

| Request | Success | What it does |
|---|---|---|
| `POST /api/v1/auth/session` | 200, or 201 for a new guest | extends your session, or makes you a guest |
| `GET /api/v1/auth/me` | 200 | guest or not, and the email of an account |
| `GET /api/v1/auth/validate` | 200 | tells another service whose session this is, the only answer with the client ID; not routed from outside |
| `POST /api/v1/auth/logout` | 204 | ends an account's session; a guest keeps theirs |

## Sign-in: `signInController.ts`

| Request | What it does |
|---|---|
| `GET /api/v1/auth/login/google` | sends the browser to Google |
| `GET /api/v1/auth/callback/google` | where Google sends it back |
| `POST /api/v1/auth/login/confirm` | switches to an existing account after the person agreed |

The callback returns the browser to the site with `?signIn=` and one of:

| Value | Meaning |
|---|---|
| `ok` | signed in. A new account keeps the guest's client ID |
| `confirm` | the account already exists, and nothing changed yet: the guest's work would be left behind |
| `already` | signed in before; sign out first |
| `failed` | it did not work; the log says why |

| Status | When |
|---|---|
| 401 | there is no session cookie, or the session is not valid |
| 403 | a change asked for by another site |
| 409 | there is no sign-in waiting to be confirmed |
| 503 | the database cannot be used, or sign-in is not configured |
| 500 | something unexpected failed |

## Health: `healthController.ts`

These need no session, and the deployment does not route them from outside.

| Request | Answers | Used for |
|---|---|---|
| `GET /health` | 200 while the process runs | restarting a stuck process |
| `GET /ready` | 200, or 503 when the database cannot be reached | deciding whether to send traffic |

## Try a guest session locally

In PowerShell, with the service running:

```
Invoke-RestMethod -Method Post http://localhost:5001/api/v1/auth/session -SessionVariable session
Invoke-RestMethod http://localhost:5001/api/v1/auth/me -WebSession $session
```

## Rules for this folder

- `/health` must not depend on the database: a database outage would then restart every instance for nothing.
- A controller only translates between HTTP and the manager. Decisions belong in the manager.
- A request that changes something is refused when it comes from another site.
