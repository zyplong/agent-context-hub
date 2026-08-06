# Tailscale 教程

[English](../TAILSCALE.md) | [简体中文](TAILSCALE.md)

Tailscale 用于在你的设备之间建立加密私有网络（**Tailnet**）。它不是必需组件，但能让 MCP 服务只暴露给自己的设备，而不需要打开公网端口。

## 两种 Token，两个安全层

| 凭据 | 控制什么 | 应保存在哪里 |
| --- | --- | --- |
| Tailscale Auth Key | 一台设备能否加入 Tailnet | Tailscale 管理后台；绝不放入 Workspace 或 MCP 配置 |
| Agent Context Hub Device Token | 一个 Agent / 设备能否调用 `/mcp` | 服务端 Secret 配置与该客户端配置 |

二者不能互换。加入私有网络不等于拥有 MCP 权限；拥有 Device Token 也不能加入 Tailnet。

```text
Tailscale → 设备能否进入私有网络？
Device Token → 客户端能否调用 MCP？
context-map → 当前 route 能读写哪些文件？
```

## 安装并加入设备

1. 从 Tailscale 官方下载页为 macOS、Windows 或 Linux 安装 Tailscale。
2. 在服务端机器和每台客户端设备登录同一个 Tailnet。
3. 每台设备执行：

```bash
tailscale status
tailscale ip -4
```

Tailscale Auth Key 只用于无人值守设备加入网络。在 Tailscale 管理后台创建，并设置最短有效期、最小标签和最小复用范围；绝不把它粘贴到 Git、Agent 提示词，或 Agent Context Hub 的 `.env`。

## 暴露本地 MCP 服务

先启动 Agent Context Hub，并确认：

```bash
curl http://127.0.0.1:3000/healthz
```

再只在 Tailnet 内发布本地端口：

```bash
tailscale serve --bg 3000
tailscale serve status
```

状态输出会给出仅 Tailnet 可访问的 HTTPS 主机名。客户端使用：

```text
https://YOUR_TAILSCALE_HOSTNAME/mcp
```

## 停止、检查与撤销

```bash
tailscale status
tailscale serve status
tailscale serve --https=443 off
tailscale logout
```

在 Tailscale 管理后台过期 Auth Key、移除遗失设备或禁用机器。还要单独从 Hub 服务端配置中移除该设备的 Device Token，然后重启 Hub。

## 常见问题

- `Connection refused`：Node MCP 服务没有监听；先检查 `/healthz`。
- `401`：私有网络正常，但 Device Token 缺失或错误。
- `403`：Token 可以读取，但没有写入权限。
- 主机名无法解析：确认两台设备在同一 Tailnet 登录，并运行 `tailscale status`。

持久运行请阅读[后台与开机启动](BACKGROUND_SERVICE.md)。`tailscale serve --bg` 会保留代理配置，但重启后不会自动启动 Node 服务。
