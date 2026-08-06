# 05 — Configure Agent Context Hub

## Suitable for

Use once the Vault is valid.

## Preconditions

Hub path and Vault repository are known; user approves configuration changes.

## Goal

Configure Hub using real paths and least privilege.

## Allowed operations

Inspect package.json, .env.example, GitHub App permissions, and existing .env; back up before changes.

## Forbidden operations

Invent environment variables, overwrite .env, enlarge GitHub App permissions, or commit secrets.

## Copyable prompt

```text
Configure Agent Context Hub using detected paths and existing scripts. Inspect before editing, back up private config, and ask confirmation before writing. Use npm ci when applicable, otherwise npm install. Run npm test, npm run typecheck, npm run build, then check health endpoints. Never print or commit secrets.
```

## Success output

Detected configuration summary, masked secret status, command results, and health result.

## Failure output

Exact failing command and a safe next diagnostic.

## Acceptance criteria

Build and tests pass; config is uncommitted and least-privilege.

## Security notes

Keep .env and private keys outside Git.

## Next entry

[06-configure-tailscale](./06-configure-tailscale.md)

