# OpenClaw setup

[English](OPENCLAW.md) | [简体中文](zh-CN/OPENCLAW.md)

OpenClaw stores outbound MCP servers under `mcp.servers` in `~/.openclaw/openclaw.json`.

Add the remote Streamable HTTP server:

```bash
openclaw mcp set agent-context-hub \
'{"url":"https://YOUR_MCP_HOST/mcp","transport":"streamable-http","headers":{"Authorization":"Bearer YOUR_DEVICE_TOKEN"}}'
```

Then verify the live connection:

```bash
openclaw mcp doctor agent-context-hub --probe
openclaw mcp probe agent-context-hub --json
```

On first use, tell the agent:

```text
Call context_routes, then context_bootstrap for this task.
Report the selected project, route, and workspace revision. Do not write anything yet.
```

At the end of a real task, say:

```text
Synchronize the task context. Summarize only verified work, include evidence and next actions, then call context_closeout using the bootstrap revision.
```

Do not share one token across devices. Create one device token per machine and rotate or revoke it independently.
