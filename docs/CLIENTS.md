# Client compatibility

[English](CLIENTS.md) | [简体中文](zh-CN/CLIENTS.md)

Agent Context Hub is an MCP server, not an OpenClaw-specific integration. Any MCP client that supports **Streamable HTTP** and custom HTTP headers can use it.

Common clients include:

- Codex
- Claude Code
- OpenClaw
- Hermes
- Cursor
- Other MCP-capable agent runtimes

All clients connect to the same endpoint and provide their own device token:

```text
https://YOUR_MCP_HOST/mcp
Authorization: Bearer YOUR_DEVICE_TOKEN
```

The client-specific configuration location and UI differ, but the server contract is identical:

1. Connect with Streamable HTTP.
2. Send `Authorization: Bearer <device-token>`.
3. Discover `context_routes`, `context_bootstrap`, `context_query`, `context_closeout`, and `context_review_candidate`.
4. Bootstrap before a task; close out only after a real task.

Create a unique token per device or agent, even when several clients run on the same machine. See each client's own MCP documentation for its configuration syntax.
