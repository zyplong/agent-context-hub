# OpenClaw 配置

[English](../OPENCLAW.md) | [简体中文](OPENCLAW.md)

OpenClaw 将外部 MCP 服务器保存于 `~/.openclaw/openclaw.json` 的 `mcp.servers`。

添加远程 Streamable HTTP MCP：

```bash
openclaw mcp set agent-context-hub \
'{"url":"https://YOUR_MCP_HOST/mcp","transport":"streamable-http","headers":{"Authorization":"Bearer YOUR_DEVICE_TOKEN"}}'
```

然后进行真实连接检测：

```bash
openclaw mcp doctor agent-context-hub --probe
openclaw mcp probe agent-context-hub --json
```

第一次使用时，可以对 Agent 说：

```text
请先调用 context_routes，再调用 context_bootstrap 读取本次任务的上下文。
告诉我选择的项目、路由和 workspace revision；暂时不要写入任何信息。
```

完成真实任务后，可以说：

```text
请同步任务上下文。仅总结已验证的工作，附上证据和下一步，
然后使用任务开始时的 bootstrap revision 调用 context_closeout。
```

不要多台设备共用一个 Token。每台机器应有独立设备 Token，方便单独更换或撤销。
