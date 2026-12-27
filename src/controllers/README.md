# Routes

Where each path is mounted is in [`../createApp.ts`](../createApp.ts); the controller only adds what comes after it.

## Account: `accountController.ts`

| Request | Success | What it does |
|---|---|---|
| `POST /api/v1/auth/login` | 200, or 201 for a new guest | extends your session, or makes you a guest; answers `account` (`guest` or the provider) and `email` |
| `GET /api/v1/auth/login/google` | 302 | sends the browser to Google |
| `GET /api/v1/auth/callback/google` | 302 | where Google sends it back |
| `POST /api/v1/auth/logout` | 204 | ends your session, a guest's too |
| `GET /api/v1/auth/me` | 200 | the same answer as `login`; 401 when there is no valid session; reads only, the session is not extended |

## Validation: `validationController.ts`

| Request | Success | What it does |
|---|---|---|
| `GET /api/v1/auth/account` | 200 | tells another service which client the session belongs to, the only answer with the client ID; not routed from outside |

The callback returns the browser to the site with `?signIn=` and one of:

| Value | Meaning |
|---|---|
| `ok` | signed in. A new account keeps the guest's client ID; an existing account switches to its own client, and the guest's work stays with the guest's client |
| `already` | signed in before; sign out first |
| `failed` | it did not work; the log says why |

| Status | When |
|---|---|
| 401 | `/me` or `/account` is asked without a session cookie, or with one that is not valid |
| 403 | a change asked for by another site |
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
Invoke-RestMethod -Method Post http://localhost:5001/api/v1/auth/login -SessionVariable session
Invoke-RestMethod http://localhost:5001/api/v1/auth/account -WebSession $session
```

## Rules for this folder

- `/health` must not depend on the database: a database outage would then restart every instance for nothing.
- A controller only translates between HTTP and the manager. Decisions belong in the manager.
- A request that changes something is refused when it comes from another site.
