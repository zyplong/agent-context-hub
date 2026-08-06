# Quick start

[English](QUICK_START.md) | [简体中文](zh-CN/QUICK_START.md)

Agent Context Hub is shared-context infrastructure, not a personal workbench. Follow this order for a first installation:

1. Copy `templates/agent-context-workspace` into a new private Workspace repository.
2. Run its onboarding flow and validate it.
3. Deploy Agent Context Hub against that private repository.
4. Join every device to the same private network, such as Tailscale.
5. Create one Device Token per client and add the MCP endpoint.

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
