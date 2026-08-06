# 故障排查

[English](../TROUBLESHOOTING.md) | [简体中文](TROUBLESHOOTING.md)

## `Connection refused`

代理存在不代表 Node 服务仍在运行。

```bash
curl http://127.0.0.1:3000/healthz
tailscale serve status
```

先启动 Node 服务，再按需恢复代理：

```bash
npm run http:start
tailscale serve --bg 3000
```

## `401 Unauthorized`

客户端已到达服务端，但 Device Token 缺失、格式错误或已撤销。确认客户端发送 `Authorization: Bearer <device-token>`，且服务端存在精确设备授权。这里不能使用 Tailscale Auth Key。

## `403 Forbidden`

Device Token 可以读取，但没有 `context_closeout` 所需写入权限。检查设备授权和 write-device allowlist；不要为了绕过问题扩大仓库权限。

## Route 未解析或有歧义

先调用 `context_routes`。使用文档中准确的项目 ID 或 alias 作为 `project_hint`；一个项目有多条 route 时再传 `route_hint`。不要依赖前缀匹配。

## Closeout 时 revision 过期

另一个 Agent 在任务开始后写入了新上下文。不要使用旧 revision 重试。重新调用 `context_bootstrap`，阅读新状态，再生成新的事实性 closeout。

## 重启后服务消失

按照[后台与开机启动](BACKGROUND_SERVICE.md)配置 LaunchAgent。`tailscale serve --bg` 只保留代理配置，不会启动 Node 服务。

## 校验数据层

在私有 Workspace 内运行：

```bash
python3 scripts/validate_workspace.py
```

连接 Agent 前修复缺失文件、占位符、无效 context-map 路径、重复 alias 或 write 权限问题。
