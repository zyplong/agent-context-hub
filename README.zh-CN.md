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

## 第一次正式使用（推荐）

如果你是第一次**正式安装和使用** Agent Context Hub，不要先把 `templates/agent-context-workspace` 当成自己的真实 Workspace，也不要把真实个人信息写进公开仓库。该目录只是公开的示例模板 / 本地冒烟测试数据。

如果你正在使用 Codex、Claude Code、Hermes、OpenClaw 或其他可执行 Agent，最简单的入口就是把本仓库地址交给它并说：

```text
帮我第一次安装并使用这个项目：
https://github.com/zyplong/agent-context-hub
```

Agent 应把这理解为**正式首次安装**，先读取 [`prompts/zh-CN/00-master-setup-wizard.md`](prompts/zh-CN/00-master-setup-wizard.md)，再按阶段执行：环境检查 → 私有 Workspace → Profile 预填 → Onboarding → Hub → 私有网络 → Device Token → 客户端配置 → MCP 注册 → 首次只读测试 → 跨 Agent 同步测试。

如果本机已经有本仓库的本地 checkout，Agent 应先验证并复用它，不要重复 clone。任何真实个人资料都只能进入你自己的**私有 Workspace 仓库**。

人工安装请从[快速开始](docs/zh-CN/QUICK_START.md)继续。

## 资源边界

Agent Context Hub 管理的是**跨 Agent 共享的执行上下文**，不是通用 RAG 知识库。它可以保存轻量级的外部资源元数据，让切换后的 Agent 知道：有哪些重要资料、为什么需要、资料在哪里、当前客户端能否访问。

模板中提供 `resources/RESOURCE_REGISTRY.yaml`。这里只保存资源引用和简洁摘要，不保存完整 PDF、文档 chunks、Embedding、数据集、凭据或临时签名下载链接。

当任务必需资料缺失时，Agent 应明确说明当前 Context Sufficiency（上下文充分性）不足，并请求用户上传资料、授权访问现有位置，或调用已经拥有该资料的外部检索 / RAG 系统。

详见[资源边界与缺失上下文处理](docs/zh-CN/RESOURCE_BOUNDARY.md)。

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

## 本地 Demo / 开发冒烟测试

下面这条路径只用于验证代码、依赖和本地 stdio MCP 读取是否正常。**它不是正式首次安装流程，也不要在示例 Workspace 中填写真实个人信息。**

```bash
git clone https://github.com/YOUR_ACCOUNT/agent-context-hub.git
cd agent-context-hub
npm install
npm test

export PERSONAL_CONTEXT_WORKSPACE="$PWD/templates/agent-context-workspace"
npm run dev
```

此时 stdio MCP 服务可以连接公开示例 Workspace，用于 Demo / Smoke Test（演示 / 冒烟测试）。完成该测试不代表私人 Workspace、远程 Hub、跨设备或跨 Agent 同步已经部署完成。

正式使用请回到上面的“第一次正式使用”，或阅读[快速开始](docs/zh-CN/QUICK_START.md)。

## 创建私有上下文工作区

把 [`templates/agent-context-workspace`](templates/agent-context-workspace) 作为模板复制到一个新的**私有** GitHub 仓库，再用自己的内容替换示例 profile、rules、projects、route map 与资源注册表。

不要公开这个工作区。不要放入 Token、私钥、密码、私人文档或完整聊天记录。

最重要的控制文件是 `context-map.yaml`：它定义每条路由可以读取哪些文件、任务结束同步可以写入哪些文件。

```yaml
common:
  always_read:
    - profile/RESPONSE_PREFERENCES.md
    - rules/EVIDENCE_POLICY.md
    - resources/RESOURCE_REGISTRY.yaml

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
- [资源边界](docs/zh-CN/RESOURCE_BOUNDARY.md)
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
3. Agent 判断当前上下文是否足够完成任务；如果必需的外部资料缺失或不可访问，应向用户请求，而不是猜测内容。
4. Agent 执行任务。
5. 完成、暂停或阻塞时，携带原 revision、事实摘要、证据和下一步调用 `context_closeout`。
6. 服务校验写入路径和并发版本，创建 Git commit，并返回新 revision 与 commit URL。
7. 未验证信息可以进入 Candidate（候选更新），再通过 `context_review_candidate` 标记为 `accepted`、`rejected` 或 `superseded`。
8. **`accepted` 不等于正式状态已更新。** 它只表示候选内容已经通过审核；正式状态仍需重新 `context_bootstrap`，再通过有证据的 `context_closeout` 写入。

不要把完整聊天记录或原始资料上传到 Hub；工作区只保存简洁、可验证的项目状态和轻量级资源元数据。

## 验证

```bash
npm test
npm run typecheck
npm run build
```

## 许可证

[MIT](LICENSE)
