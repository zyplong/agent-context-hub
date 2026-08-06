# Quick start

[English](QUICK_START.md) | [简体中文](zh-CN/QUICK_START.md)

Agent Context Hub is shared-context infrastructure, not a personal workbench. Follow this order for a first installation:

1. Copy `templates/agent-context-workspace` into a new private Workspace repository.
2. Run its onboarding flow and validate it.
3. Deploy Agent Context Hub against that private repository.
4. Join every device to the same private network, such as Tailscale.
5. Create one Device Token per client and add the MCP endpoint.

## Safe setup commands

The included commands avoid guessing paths or printing secrets. Run these from the Hub repository:

```bash
# Read-only: checks project files, required .env fields, Tailscale, local /healthz, and /mcp.
npm run setup:check

# Read-only preview of the interactive wizard.
npm run setup:interactive -- --dry-run

# Preview a new read-only client grant; does not change .env.
npm run device:add -- --id codex-macbook --read

# Create it only after reviewing the preview. This first backs up .env,
# then prints the new token once.
npm run device:add -- --id codex-macbook --read --apply
```

Write access is deliberately more explicit:

```bash
npm run device:add -- --id codex-writer --read --write --confirm-write --apply
```

Use a unique device ID and token for each client. Store the token only in the client's secret store or local environment—not in Git, issue comments, screenshots, or chat logs.

After Tailscale provides the real private HTTPS address, produce a non-secret connection profile:

```bash
npm run setup:print-client -- --client codex --url https://YOUR_HOST.ts.net/mcp
```

The command does not write a client configuration file or guess a file path; paste the output into the chosen client's current MCP configuration flow.

## Local smoke test

```bash
git clone https://github.com/YOUR_ACCOUNT/agent-context-hub.git
cd agent-context-hub
npm install
npm test

export PERSONAL_CONTEXT_WORKSPACE="$PWD/templates/agent-context-workspace"
npm run dev
```

This confirms local stdio reads. It does not create a remote service or expose personal data.

## Cross-device minimum path

```text
private Workspace → validate → GitHub App → .env secrets → npm run http:start
→ private HTTPS/Tailscale endpoint → one Device Token per Agent → live probe
```

Read [Workspace setup](WORKSPACE_SETUP.md), [Tailscale](TAILSCALE.md), and [Background service](BACKGROUND_SERVICE.md) before using a remote endpoint.
