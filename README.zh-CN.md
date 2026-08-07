# Agent Context Hub

[English](README.md) | [简体中文](README.zh-CN.md)

Agent Context Hub 是一个可复用的 MCP 服务，用于让多个 AI Agent 和多台设备读取同一份、可版本追踪的上下文。它不局限于 OpenClaw：Codex、Claude Code、Hermes、Cursor、OpenClaw，以及任何支持 Streamable HTTP MCP 的客户端，都能连接到同一个工作区。

> **它不是个人工作台。** Agent Context Hub 不是 Dashboard（仪表盘）、任务管理器、聊天 UI，也不是一个新的 Agent。它是共享上下文基础设施：私有 Workspace 是数据层 / 事实层；Agent Context Hub 是访问层 / 同步层 / 权限层 / 版本层。

它将可读的 Markdown 和 YAML 保存在一个**私有 GitHub 上下文工作区仓库**中，并以少量 MCP 工具提供读取和受控写回。本公开仓库只包含服务代码、测试、说明和通用示例。

## 解决什么问题

- 不同 Agent、不同设备读取相同的个人偏好、规则、Skills 和项目状态。
- GitHub `main` 是唯一事实来源，不依赖聊天记录或黑盒 Memory。
- 每台设备使用独立 Token，可以单独撤销权限。
- 任务结束同步只能更新白名单中的项目状态文件，并会拒绝过期的并发写入。

## MCP 工具

| 工具 | 作用 |
| --- | --- |
| `context_routes` | 发现可用项目、别名和路由。 |
| `context_bootstrap` | 按任务加载最小必要上下文，并返回工作区版本。 |
| `context_query` | 在指定范围内检索，结果携带来源路径。 |
| `context_closeout` | 将有证据的任务收口写入被允许的状态文件。 |
| `context_review_candidate` | 接受、拒绝或标记候选更新为已替代；不会自动把它升级为正式状态。 |

## 客户端支持状态

服务器对支持 Streamable HTTP MCP 的客户端是**协议兼容**的，但“协议兼容”不等于“已经完成真实环境接入验证”。

| 客户端 | 当前状态 |
| --- | --- |
| OpenClaw | 已有配置文档；每个版本仍应按真实验收报告记录 Live Validation（真实验证）。 |
| Codex | 协议兼容；除非真实验收报告已记录，否则视为真实接入待验证。 |
| Hermes | 协议兼容；除非真实验收报告已记录，否则视为真实接入待验证。 |
| Claude Code | 协议兼容；除非真实验收报告已记录，否则视为真实接入待验证。 |

在 README 或 Release 中写“已真实验证”前，请先按[真实多设备验收](docs/zh-CN/REAL_MULTI_DEVICE_VALIDATION.md)执行并保存证据。

## 快速开始

```bash
git clone https://github.com/YOUR_ACCOUNT/agent-context-hub.git
cd agent-context-hub
npm install
npm test

export PERSONAL_CONTEXT_WORKSPACE="$PWD/templates/agent-context-workspace"
npm run dev
```

此时 stdio MCP 服务已经可以被 MCP 客户端启动。它启动后不会持续打印普通日志。

需要完整引导时，先阅读[快速开始](docs/zh-CN/QUICK_START.md)。

## 创建私有上下文工作区

把 [`templates/agent-context-workspace`](templates/agent-context-workspace) 作为模板复制到一个新的**私有** GitHub 仓库，再用自己的内容替换示例 profile、rules、projects 与 route map。

不要公开这个工作区。不要放入 Token、私钥、密码、私人文档或完整聊天记录。

最重要的控制文件是 `context-map.yaml`：它定义每条路由可以读取哪些文件、任务结束同步可以写入哪些文件。

```yaml
common:
  always_read:
    - profile/RESPONSE_PREFERENCES.md
    - rules/EVIDENCE_POLICY.md

routes:
  sample_project_code:
    project_id: sample-project
    aliases: [sample-project, Sample Project]
    task_aliases: [code, fix, review]
    read:
      - projects/sample-project/CURRENT_STATE.yaml
      - projects/sample-project/NEXT_ACTIONS.md
    write:
      - projects/sample-project/CURRENT_STATE.yaml
      - projects/sample-project/NEXT_ACTIONS.md
```

## 跨设备部署

跨设备使用时，在一台可信机器或服务器运行 HTTP 服务，并让客户端通过 HTTPS 访问。

- [部署指南](docs/zh-CN/DEPLOYMENT.md)
- [OpenClaw 配置](docs/zh-CN/OPENCLAW.md)
- [客户端兼容性](docs/zh-CN/CLIENTS.md)
- [Workspace 初始化](docs/zh-CN/WORKSPACE_SETUP.md)
- [Agent 提示词](docs/zh-CN/AGENT_PROMPTS.md)
- [分阶段提示词包](prompts/zh-CN/README.md)
- [Tailscale 教程](docs/zh-CN/TAILSCALE.md)
- [后台与开机启动](docs/zh-CN/BACKGROUND_SERVICE.md)
- [故障排查](docs/zh-CN/TROUBLESHOOTING.md)
- [真实多设备验收](docs/zh-CN/REAL_MULTI_DEVICE_VALIDATION.md)
- [安全模型](SECURITY.md)

服务使用 GitHub App 读取私有工作区。只有开启 `context_closeout` 写回时，GitHub App 才需要 `Contents: Read and write`。

```bash
cp .env.example .env
# 填入你自己的 GitHub App 和设备 Token；不要提交 .env。
npm run build
npm run http:start
```

## 任务生命周期

1. Agent 不知道可用路由时，先调用 `context_routes`。
2. 任务开始前调用 `context_bootstrap`，保存返回的 `workspaceRevision`。
3. Agent 执行任务。
4. 完成、暂停或阻塞时，携带原 revision、事实摘要、证据和下一步调用 `context_closeout`。
5. 服务校验写入路径和并发版本，创建 Git commit，并返回新 revision 与 commit URL。
6. 未验证信息可以进入 Candidate（候选更新），再通过 `context_review_candidate` 标记为 `accepted`、`rejected` 或 `superseded`。
7. **`accepted` 不等于正式状态已更新。** 它只表示候选内容已经通过审核；正式状态仍需重新 `context_bootstrap`，再通过有证据的 `context_closeout` 写入。

不要上传完整聊天记录；工作区只保存简洁、可验证的项目状态。

## 验证

```bash
npm test
npm run typecheck
npm run build
```

## 许可证

[MIT](LICENSE)
