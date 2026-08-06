# 快速开始

[English](../QUICK_START.md) | [简体中文](QUICK_START.md)

Agent Context Hub 是共享上下文基础设施，不是个人工作台。首次使用按以下顺序进行：

1. 将 `templates/agent-context-workspace` 复制到新的私有 Workspace 仓库。
2. 运行首次初始化流程并校验 Workspace。
3. 让 Agent Context Hub 连接该私有仓库。
4. 让每台设备加入同一个私有网络，例如 Tailscale。
5. 为每个客户端创建独立 Device Token，并配置 MCP Endpoint。

## 安全安装命令

仓库内置命令不会猜测路径，也不会打印已有敏感值。在 Hub 仓库目录执行：

```bash
# 只读：检查项目文件、.env 必填项、Tailscale、本机 /healthz 和 /mcp。
npm run setup:check

# 交互向导的只读预览。
npm run setup:interactive -- --dry-run

# 预览新增一个只读客户端授权；不会修改 .env。
npm run device:add -- --id codex-macbook --read

# 确认预览后才实际创建：先备份 .env，再只显示一次新 Token。
npm run device:add -- --id codex-macbook --read --apply
```

写权限需要更明确的确认：

```bash
npm run device:add -- --id codex-writer --read --write --confirm-write --apply
```

每个客户端都使用独立的设备 ID 和 Token。Token 只能存入客户端的本地 Secret Store（密钥存储）或本地环境变量，绝不能提交到 Git、Issue、截图或聊天记录中。

Tailscale 得到真实的私有 HTTPS 地址后，可生成不含秘密的连接信息：

```bash
npm run setup:print-client -- --client codex --url https://YOUR_HOST.ts.net/mcp
```

该命令不会猜测或写入客户端配置文件路径；请将输出按目标客户端当前的 MCP 配置方式手动登记。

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
