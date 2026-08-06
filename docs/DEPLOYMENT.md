# Deployment guide

[English](DEPLOYMENT.md) | [简体中文](zh-CN/DEPLOYMENT.md)

## Create a GitHub App

Create a GitHub App owned by your account or organization. Install it only on the private context workspace repository.

Set repository permissions:

- `Contents: Read-only` for a read-only server.
- `Contents: Read and write` when enabling `context_closeout`.

Generate a private key and keep the `.pem` file outside this repository.

## Configure server secrets

```bash
cp .env.example .env
chmod 600 .env
```

Fill the GitHub owner, private workspace repository, GitHub App ID, installation ID, private-key path, and device grants. Use a unique random token for every device.

```bash
openssl rand -hex 32
```

Example device grants:

```text
PERSONAL_CONTEXT_DEVICE_TOKENS_JSON='[{"deviceId":"laptop","token":"replace-me","scopes":["context:read"]}]'
PERSONAL_CONTEXT_WRITE_DEVICE_IDS=laptop
```

## Run the service

```bash
npm install
npm run build
npm run http:start
```

Check the local health endpoint:

```bash
curl http://127.0.0.1:3000/healthz
```

For cross-device use, put the service behind HTTPS. Bind to `127.0.0.1` behind a reverse proxy, or use a private network such as Tailscale. Do not expose an unauthenticated HTTP port to the public internet.

## Make it persistent on macOS

Use a LaunchAgent instead of leaving a terminal open. The agent should run `npm run http:start` with this project as its working directory and `KeepAlive` enabled.

Tailscale Serve, if used, is a separate proxy configuration. It does not start the Node server for you.

## Verify every client

Every device should run its MCP client's equivalent of a live probe. In OpenClaw:

```bash
openclaw mcp doctor agent-context-hub --probe
```

The probe should list all four MCP tools.
