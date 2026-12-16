# CI workflows

| File | Runs on | What it does |
|---|---|---|
| `ci.yml` | every pull request and every merge to `main` | `test` runs all the tests. `image` builds the image, starts it and calls it, scans it and checks the manifests. On a merge it also publishes the image and the manifests |
| `contracts-check.yml` | every pull request | requires a higher contracts version when `contracts/src` changed |
| `publish-contracts.yml` | a merge that changes the contracts, or by hand from `main` | tests, then publishes the contracts to npm if that version is new |

## Rules for this folder

- **Do not rename the jobs `test`, `image` and `contracts`.** `main` requires checks with these names, so a renamed one blocks every merge.
- **Do not rename `publish-contracts.yml`.** npm accepts publishing only from that file name, so there is no token to store.
- Actions are pinned to a commit, with the version in a label beside it.
- The tests start what they need from `compose.yaml`. The smoke test in `ci.yml` pins its Postgres image by digest.
- The scan fails on a high or critical vulnerability that already has a fix. Update the dependency or the base image; do not switch the scan off.
