# 客户端兼容性

[English](../CLIENTS.md) | [简体中文](CLIENTS.md)

Agent Context Hub 是标准 MCP 服务，不是 OpenClaw 专用集成。只要客户端支持 **Streamable HTTP MCP** 和自定义 HTTP Headers，就可以使用。

常见客户端包括：

- Codex
- Claude Code
- OpenClaw
- Hermes
- Cursor
- 其他支持 MCP 的 Agent Runtime

所有客户端连接同一个 MCP Endpoint，但每个设备或 Agent 使用自己的 Token：

```text
https://YOUR_MCP_HOST/mcp
Authorization: Bearer YOUR_DEVICE_TOKEN
```

不同客户端的配置文件位置和界面不同，但服务端契约相同：

1. 使用 Streamable HTTP 连接。
2. 发送 `Authorization: Bearer <设备Token>`。
3. 发现 `context_routes`、`context_bootstrap`、`context_query`、`context_closeout`、`context_review_candidate`。
4. 每次任务前 bootstrap；仅在真实任务结束后 closeout。

每台设备或每个 Agent 都应使用独立 Token；即使多个客户端在同一台机器运行，也便于以后单独轮换或撤销。客户端具体配置语法请参考各自的 MCP 文档。
