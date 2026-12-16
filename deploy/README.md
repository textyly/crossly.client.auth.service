# Deployment

Kubernetes manifests, built with kustomize. They name no cluster, domain or secret value, so anyone can use them.

| File | What it is |
|---|---|
| `kustomization.yaml` | lists the manifests, sets the namespace and the image, and turns `config.env` into a ConfigMap |
| `deployment.yaml` | the service and its health checks |
| `service.yaml` | its address inside the cluster |
| `ingress.yaml` | routes the public endpoints, one by one, on the host `crossly.localhost` |
| `config.env` | the production settings that are not secret; the smoke test in CI uses it too |

## What the cluster must provide

- The namespace.
- A Postgres server for this service, with backups: it holds every account.
- A Secret named `crossly-auth` with the key `DATABASE_URL`, and `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google sign-in:

```
kubectl -n crossly create secret generic crossly-auth --from-literal=DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DATABASE
```

- Kubernetes 1.30 or newer.
- A limit on requests per visitor at the entrance: anyone may create a guest or start a sign-in.
- If the cluster restricts outgoing traffic, access from this service to Google.

## Your own address

`CROSSLY_PUBLIC_URL` and the host of the Ingress must both be the address people use in the browser, or the service refuses their requests. Patch both from your own `kustomization.yaml`, without editing this folder:

```yaml
resources:
  - https://github.com/textyly/crossly.client.auth.service//deploy?ref=main

patches:
  - target:
      kind: ConfigMap
      name: crossly-auth
    patch: |-
      - op: replace
        path: /data/CROSSLY_PUBLIC_URL
        value: https://crossly.example.org
  - target:
      kind: Ingress
      name: crossly-auth
    patch: |-
      - op: replace
        path: /spec/rules/0/host
        value: crossly.example.org
```

With Flux, put the same `patches` into your `Kustomization`. For Google sign-in, register `<your address>/api/v1/auth/callback/google` in Google's console.

## Telemetry

The service can send traces, metrics and logs with [OpenTelemetry](../src/telemetry/README.md). It is **off** until you turn it on. With a collector, set `OTEL_SDK_DISABLED` to `false` and `OTEL_EXPORTER_OTLP_ENDPOINT` to the collector's address for OTLP over **HTTP**, usually port 4318, in the same ConfigMap patch. If the collector asks for a key, add `OTEL_EXPORTER_OTLP_HEADERS` to the Secret.

## How it gets deployed

On every merge to `main`, CI publishes this folder next to the image, as `ghcr.io/textyly/crossly-auth-manifests:main`, with the image tag of that merge. A cluster follows that artifact.

To apply it by hand:

```
kubectl apply -k deploy
```

In the repository the image tag is `main`, the newest merge. CI writes the exact tag of each merge into what it publishes.

## Rules for this folder

- Never add a secret value, or the name of a real cluster or domain.
- A new setting that is not secret goes into `config.env`; see [`../CONTRIBUTING.md`](../CONTRIBUTING.md).
- A new public endpoint goes into `ingress.yaml`. `/api/v1/auth/validate` never does.
- On a change to `config.env` the ConfigMap gets a new name, so the instances restart by themselves. A changed Secret needs a restart.
- The short pause before shutdown in `deployment.yaml` lets an instance keep answering while traffic is moved away from it.
