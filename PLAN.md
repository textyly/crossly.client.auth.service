# Plan

What is left to bring this service to the same structure and experience as the preferences service, which is the template. The design is in the hub's decision records 0007 (identity and sessions) and 0008 (rules every backend service follows).

## Steps

- [x] **1. Local experience.** `compose.yaml`, the `setup` and `start` scripts, running and debugging from VS Code, the license. Done when a fresh clone runs with F5.
- [x] **2. Image and manifests.** `Dockerfile`, `.dockerignore` and `deploy/`. The ingress lists the public endpoints one by one, so that `/api/v1/auth/validate` stays private. Google's settings stay optional. Done when the image runs and the manifests render.
- [x] **3. CI.** Tests, image, smoke test, vulnerability scan, manifests, contracts check and publishing. The smoke test creates a guest, reads it from a second instance and stops the database. Done when a pull request is checked automatically.
- [ ] **4. Documentation.** `README.md`, `CONTRIBUTING.md`, `AGENTS.md`, a `README.md` per folder and the test that checks their links. Done when a newcomer finds their way from the root to the code.
- [ ] **5. GitHub and npm.** `main` protected with the CI checks required, trusted publishing of the contracts, a public image. Done when a merge publishes everything.
- [ ] **6. Deployment**, by whoever operates an instance. A database with backups, the secrets, the public address in both the ingress and `CROSSLY_PUBLIC_URL`, network rules that let the service reach Google, and a request limit at the entrance. Done when preferences can be saved and read through the public address.

## Elsewhere

These need other repositories.

- [ ] The editor uses `POST /session`, the new sign-in addresses, and the question on `?signIn=confirm`.
- [ ] The patterns service asks `/validate` instead of reading a token.
- [ ] When a guest signs in to an existing account, their patterns move to it, before the first release.
- [ ] Decision 0007 says: sessions last a year, and signing out gives a new guest.

## Later

- [ ] Sign-in tried against a real Google client.
- [ ] Expired sessions and guests that no one can reach are removed.
- [ ] Signing out everywhere.
