# 部署指南

[English](../DEPLOYMENT.md) | [简体中文](DEPLOYMENT.md)

## 创建 GitHub App

创建一个属于你个人或组织的 GitHub App，并且只把它安装到私有上下文工作区仓库。

仓库权限：

- 只读取服务：`Contents: Read-only`。
- 需要 `context_closeout` 写回：`Contents: Read and write`。

生成私钥后，把 `.pem` 文件保存在本仓库之外。

## 配置服务端密钥

```bash
cp .env.example .env
chmod 600 .env
```

填写 GitHub Owner、私有工作区仓库、GitHub App ID、Installation ID、私钥路径和设备授权。每台设备都应该使用独立随机 Token：

```bash
openssl rand -hex 32
```

设备授权示例：

```text
PERSONAL_CONTEXT_DEVICE_TOKENS_JSON='[{"deviceId":"laptop","token":"replace-me","scopes":["context:read"]}]'
PERSONAL_CONTEXT_WRITE_DEVICE_IDS=laptop
```

## 运行服务

```bash
npm install
npm run build
npm run http:start
```

检查本地健康状态：

```bash
curl http://127.0.0.1:3000/healthz
```

跨设备使用时，应通过 HTTPS 暴露服务。可以将服务绑定到 `127.0.0.1` 并放在反向代理之后，也可以使用 Tailscale 等私有网络。不要把未经认证的 HTTP 端口暴露到公网。

## 在 macOS 上保持常驻

使用 LaunchAgent，而不是让终端一直开着。LaunchAgent 应以项目目录为工作目录运行 `npm run http:start`，并启用 `KeepAlive`。

如果使用 Tailscale Serve，它只是代理，不会自动启动 Node 服务。

## 验证客户端

每台设备都要进行一次真实探测。以 OpenClaw 为例：

```bash
openclaw mcp doctor agent-context-hub --probe
```

成功时应看到四个 MCP 工具。
