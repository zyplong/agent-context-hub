# Agent Context Hub：跨设备、跨 Agent 个人上下文系统设计

> 状态：v0.2 设计雏形；本地与远程只读 MCP 纵向切片已实现
> 日期：2026-08-04  
> 范围：只解决个人信息、协作偏好和项目状态在多个 Agent、多个设备之间的读取与受控更新；不做个人工作台。

## 1. 产品定义

Agent Context Hub 是一个单用户、跨 Agent 的远程个人上下文服务。

它让 Codex、Claude Code、Hermes、OpenClaw 和其他 MCP 客户端能够：

1. 在任务开始时读取同一份最新个人信息和项目状态；
2. 在任务中按需获取规则、Skills、决策和历史经验；
3. 在任务结束时提交结构化收口结果；
4. 自动生成个人上下文仓库的候选更新和 GitHub Draft PR；
5. 在用户合并 PR 后，让其他 Agent 在下次读取时获得新状态。

系统不把每个 Agent 自带的 Memory 当作正式数据源。Agent Memory 只保存一个稳定事实：正式个人上下文必须从 Agent Context Hub 重新读取。

## 2. 核心原则

1. **GitHub 私有仓库是唯一正式事实源**：正式状态只存在于 `main`。
2. **MCP 是统一访问层**：Agent 不需要理解 Git、文件路径和仓库结构。
3. **读取自动化，写入候选化**：Agent 可以自动创建更新提案，但默认不能直接修改 `main`。
4. **项目事实与长期记忆分离**：动态项目状态不写入 Agent 永久记忆。
5. **证据先于结论**：代码存在、测试通过、Mock 验证和 Live 验证必须分开。
6. **索引不是事实源**：缓存、全文索引或向量索引都可以从 Git 重建。
7. **敏感信息不进入系统**：密钥、Token、密码和证件不得进入 Git、索引或模型日志。

## 3. 总体架构

```text
Codex / Claude Code / Hermes / OpenClaw / 其他 Agent
                         │
                  MCP Streamable HTTP
                         │
              Agent Context Hub Server
        ┌────────────────┼────────────────┐
        │                │                │
   身份与权限        Context Module    Closeout Module
   token/scope        路由/读取/检索     校验/diff/PR
        │                │                │
        └────────────────┼────────────────┘
                         │
                  GitHub Repository
               main = 唯一正式事实源
                         │
              Draft PR → 用户审核 → Merge
                         │
                 Webhook / 缓存失效
```

建议把代码和私人数据拆成两个仓库：

```text
agent-context-hub       # MCP Server、Schema、测试、部署代码
personal-context-workspace   # 私有个人资料与项目状态
```

这样未来可以公开 MCP 引擎，而不公开私人数据。

## 4. 最小外部 Interface

MCP Server 应当是一个深模块：Agent 只学习三个主要工具，复杂的路由、GitHub、校验、冲突处理和 PR 创建隐藏在实现内部。

### 4.1 `context_bootstrap`

任务开始时调用。

输入：

```json
{
  "task": "检查 Sample Project 的真实主链路",
  "project_hint": "sample-project",
  "max_chars": 12000
}
```

输出：

```json
{
  "workspace_revision": "68987eb",
  "project_id": "sample-project",
  "profile": "与当前任务有关的稳定个人偏好",
  "rules": ["证据规则", "权限规则", "输出规则"],
  "project_state": {},
  "decisions": [],
  "next_actions": [],
  "applicable_skills": [],
  "freshness": {
    "updated_at": "2026-08-04T22:00:00+09:00",
    "source": "github-main"
  }
}
```

服务器内部根据现有 `context-map.yaml` 决定加载哪些文件，不让 Agent 自己拼路径。没有 `project_hint` 时只加载 `common.always_read`；项目与任务 route 分别由 `project_hint`、`route_hint` 表达，避免把内部 route 名作为调用前提。

### 4.2 `context_query`

任务执行中按需查询，不一次加载整个仓库。

输入：

```json
{
  "query": "用户对真实环境验证有什么要求？",
  "scopes": ["rules", "memory", "projects/sample-project"],
  "max_chars": 6000
}
```

输出必须携带来源路径、Git commit、证据等级和更新时间，避免返回无法追溯的摘要。

### 4.3 `context_closeout`

任务完成、暂停或失败时调用。项目 route 显式允许的动态状态文件可同步到 `main`；个人 profile、rules 和权限配置不提供 MCP 写入接口，继续通过人工审核的 Draft PR 更新。

输入：

```json
{
  "project_hint": "sample-project",
  "route_hint": "sample_project_code",
  "base_revision": "github:68987eb",
  "summary": "完成真实模型工具调用链路检查",
  "status": "tested_live",
  "evidence": ["pytest tests/live: 12 passed"],
  "next_actions": ["在第二台设备验证读取"]
}
```

当前实现对应的 MCP 工具为 `context_closeout`：它只允许当前 route 的 `write` 白名单文件，使用读取 revision 作为 GitHub commit 的父提交，并通过 non-force ref update 防止并发 Agent 覆盖。项目状态可立即同步到 `main`；profile、rules 与权限配置不在此写入范围内。

输出：

```json
{
  "projectId": "sample-project",
  "route": "sample_project_code",
  "previousRevision": "github:68987eb",
  "workspaceRevision": "github:abc1234",
  "commitUrl": "https://github.com/.../commit/abc1234",
  "changedPaths": []
}
```

## 5. 读取流程

```text
用户在任意设备启动 Agent
→ Agent 的 Personal Context Skill 被触发
→ 调用 context_bootstrap
→ MCP Server 读取 GitHub main 最新 commit
→ 必要时先调用 context_routes 发现 aliases 与 route
→ 根据 project_hint + route_hint（或唯一 task alias）查询 context-map.yaml
→ 加载最小必要 Profile、Rules、Project、Skill、Memory
→ 返回带版本和来源的 Context Pack
→ Agent 开始任务
```

不是把资料永久复制进 Agent，而是每次任务读取最新正式版本。

## 6. 更新流程

```text
任务结束
→ 用户触发 Personal Context Skill 的 closeout 模式
→ Agent 整理结构化结果和证据
→ 调用 context_closeout，并携带 bootstrap 的 base_revision
→ Server 拒绝已过期的 base_revision
→ Schema 校验
→ 状态与证据一致性校验
→ 基础凭据特征拦截
→ 仅更新 write 白名单中的 CURRENT_STATE / NEXT_ACTIONS
→ 创建 fast-forward-only Git commit 到 main
→ 返回 commit 链接，缓存失效
→ 其他 Agent 下次 bootstrap 读到新状态
```

如果 `base_revision` 已过期，服务器返回 `CONTEXT_CLOSEOUT_STALE`，禁止静默覆盖其他 Agent 已经提交的状态。

## 7. Skill 的职责

所有 Agent 使用同一份语义上的 Skill，但按各 Agent 的安装格式提供 Adapter。

```text
personal-context-skill/
├── SKILL.md                # 权威流程
└── adapters/
    ├── codex/
    ├── claude-code/
    ├── hermes/
    └── openclaw/
```

Skill 只负责：

- 识别何时调用 `context_bootstrap`；
- 提醒 Agent 按需调用 `context_query`；
- 在用户要求收口时整理证据并调用 `context_closeout`；
- 展示 MCP 返回的 commit、revision 和写入路径。

Skill 不负责：

- 保存完整个人资料副本；
- 自己操作 GitHub；
- 自己判断是否可以合并 `main`；
- 把聊天原文当成正式状态。

建议用户交互：

```text
$personal-context start sample-project
$personal-context closeout sample-project
```

部分 Agent 可以根据 Skill 触发描述自动调用；不支持自动触发的 Agent 仍可由用户显式输入。

## 8. 对现有 personal-context-workspace 的最小调整

现有目录可以继续使用。第一版只需要增强以下内容。

### 8.1 强化 `CURRENT_STATE.yaml`

增加：

```yaml
project_id: sample-project
updated_at: 2026-08-04T22:00:00+09:00
updated_by:
  agent: codex
  device_id: macbook-main
source_revision: 68987eb
project_revision: abc1234
status: in_progress
verification_level: tested_unit
evidence: []
```

### 8.2 强化 `context-map.yaml`

路由声明现已支持：

- `project_id`：稳定的规范项目 ID；
- `aliases`：中英文等精确项目别名；
- `task_aliases`：同项目多个 route 的任务区分词；

后续再增加：

- 每种 route 允许读取的 scope；
- closeout 时允许修改的文件；
- 最大上下文大小；
- 是否包含个人敏感信息；
- 需要的 Agent 权限等级。

### 8.3 强化校验

把现有 `validate_workspace.py` 扩展为：

- YAML/JSON Schema 校验；
- 状态枚举校验；
- `tested_live` 必须存在 Live 证据；
- `completed` 必须满足 completion criteria；
- 更新时间、Agent、Git revision 必填；
- 文件间引用有效；
- 敏感信息扫描；
- Agent 只能修改 route 允许的文件。

## 9. MCP Server 内部模块

```text
src/
├── context/               # 深模块的外部 Interface
│   ├── bootstrap.ts
│   ├── query.ts
│   └── closeout.ts
├── domain/
│   ├── context-pack.ts
│   ├── project-state.ts
│   ├── evidence.ts
│   └── proposal.ts
├── adapters/
│   ├── github-source.ts
│   ├── github-proposal.ts
│   ├── auth.ts
│   └── search-index.ts
├── policies/
│   ├── permissions.ts
│   ├── state-transition.ts
│   └── secret-scan.ts
├── mcp/
│   └── server.ts
└── tests/
```

外部只有三个主要工具；GitHub 与将来的其他存储实现作为内部 Adapter，避免 MCP 工具变成一组 Git 命令的浅层包装。

## 10. 认证与权限雏形

### 原型阶段

- 全程 HTTPS；
- 每个 Agent/设备一个独立随机 Token；
- Server 只保存 Token hash；
- 原型期通过移除设备配置并重启服务撤销 Token；持久化的单独撤销将在稳定版本实现；
- scope 示例：`context:read`、`project:update-proposal`；
- GitHub 凭据只存在服务端；
- 使用 GitHub App，不把个人 PAT 发给 Agent。

### 稳定版本

- 改为 MCP OAuth 2.1；
- 独立 `client_id` 标识 Agent/设备；
- 短期 access token + 可撤销 refresh token；
- 所有读取、查询和 closeout 写入审计日志。

Agent 永远不能通过 MCP 获得 GitHub App 私钥。

## 11. 技术选择

建议第一版：

```text
TypeScript
├── @modelcontextprotocol/sdk
├── Zod / JSON Schema
├── GitHub App + Octokit
├── Streamable HTTP
├── SQLite FTS5（本地开发，可选）
└── Vitest
```

第一版直接通过 GitHub API 读取文件即可，不先做向量数据库。资料规模变大后，再加入 PostgreSQL 全文索引或向量索引；索引仍然只是可重建投影。

## 12. 实施阶段

### Phase 0：数据契约

- 为 Profile、Project State、Evidence、Proposal 建 Schema；
- 升级 `CURRENT_STATE.yaml` 和验证脚本；
- 用现有四个项目数据跑通校验。

验收：所有现有数据可以被确定性读取和校验。

### Phase 1：只读 MCP

- 实现 `context_bootstrap` 和 `context_query`；
- 先通过 stdio 本地验证；
- 再部署 Streamable HTTP；
- 接入两个 Agent，例如 Codex 和 Hermes。

验收：两个设备、两个 Agent 对同一任务返回相同 `workspace_revision` 和正式项目状态。

### Phase 2：受控项目状态更新

- 实现 `context_closeout`；
- 实现状态转换、证据和敏感信息校验；
- 仅对 `write` 白名单创建 fast-forward-only Git commit；
- 实现过期 `base_revision` 冲突处理。

验收：Agent 无法修改白名单外的文件；成功收口必定产生可追溯 commit。

### Phase 3：远程认证与适配

- 每设备 Token 与 scope；
- Codex、Claude Code、Hermes、OpenClaw Adapter；
- 审计日志和 Token 撤销；
- 稳定后升级 OAuth 2.1。

验收：撤销一台设备的 Token 不影响其他设备，越权调用被服务端拒绝。

## 13. 第一版明确不做

- 个人工作台或可视化 UI；
- 自动保存所有聊天；
- Agent 推理轨迹同步；
- 自动更新 profile、rules、权限或安全配置；
- 多用户和团队权限；
- 知识图谱；
- 复杂向量数据库；
- 日历、提醒和任务管理；
- 让服务器内的 LLM 自主改写正式资料。

## 14. 雏形成功标准

第一版只需要证明一个闭环：

```text
设备 A 的 Codex 读取项目状态
→ 完成任务
→ Skill 调用 context_closeout（携带 base_revision）
→ MCP 原子提交受限项目状态到 main
→ 设备 B 的 Hermes 重新 bootstrap
→ 读取到相同的新 commit 和项目状态
```

这个闭环成功，才说明“跨 Agent 个人上下文同步”成立。
