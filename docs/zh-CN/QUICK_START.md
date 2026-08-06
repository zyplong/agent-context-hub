# 快速开始

[English](../QUICK_START.md) | [简体中文](QUICK_START.md)

Agent Context Hub 是共享上下文基础设施，不是个人工作台。首次使用按以下顺序进行：

1. 将 `templates/agent-context-workspace` 复制到新的私有 Workspace 仓库。
2. 运行首次初始化流程并校验 Workspace。
3. 让 Agent Context Hub 连接该私有仓库。
4. 让每台设备加入同一个私有网络，例如 Tailscale。
5. 为每个客户端创建独立 Device Token，并配置 MCP Endpoint。

## 本地冒烟测试

```bash
git clone https://github.com/YOUR_ACCOUNT/agent-context-hub.git
cd agent-context-hub
npm install
npm test

export PERSONAL_CONTEXT_WORKSPACE="$PWD/templates/agent-context-workspace"
npm run dev
```

该步骤只验证本地 stdio 读取；不会部署远程服务，也不会暴露个人信息。

## 跨设备最小路径

```text
私有 Workspace → validate → GitHub App → .env secrets → npm run http:start
→ 私有 HTTPS/Tailscale Endpoint → 每个 Agent 独立 Device Token → 真实 probe
```

远程使用前，请继续阅读 [Workspace 初始化](WORKSPACE_SETUP.md)、[Tailscale 教程](TAILSCALE.md) 和[后台与开机启动](BACKGROUND_SERVICE.md)。
