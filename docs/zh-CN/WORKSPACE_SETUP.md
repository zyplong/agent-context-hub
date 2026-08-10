# Workspace 初始化

[English](../WORKSPACE_SETUP.md) | [简体中文](WORKSPACE_SETUP.md)

Workspace 是私有的**数据层 / 事实层**。Agent Context Hub 只负责读取和同步，不是第二个数据库，更不应该变成聊天记录存档。

## 先初始化 Workspace，再部署 MCP

正式首次安装推荐从 [`prompts/zh-CN/00-master-setup-wizard.md`](../../prompts/zh-CN/00-master-setup-wizard.md) 开始。Workspace 初始化对应其中的阶段 2 → 4，不再使用旧的 `ONBOARDING_PROMPT.md` 文件。

1. 使用 Agent Context Hub 中公开的 `templates/agent-context-workspace` 目录。
2. 由该模板创建新的私有仓库。
3. 按 [`02-create-workspace.md`](../../prompts/zh-CN/02-create-workspace.md) 定位或创建私有 Workspace。
4. 按 [`03-prefill-profile.md`](../../prompts/zh-CN/03-prefill-profile.md) 只预填有来源的 Profile 事实。
5. 按 [`04-complete-onboarding.md`](../../prompts/zh-CN/04-complete-onboarding.md) 收集缺失信息；不确定内容放入 `onboarding/PENDING_REVIEW.yaml`。
6. 用户自行复核草稿。只有 `confirmed` 项可以写入 `profile/`、`projects/` 与 `rules/`。
7. 运行 `python3 scripts/validate_workspace.py`。
8. 提交到私有仓库后，再部署 Hub。

> `templates/agent-context-workspace` 是公开模板。不要直接在公开 Hub 仓库里的这个目录写入真实个人信息。真实数据必须写入你自己的私有 Workspace 仓库。

## 三层信息

- `profile/`：稳定背景、目标、回答偏好和设备说明。
- `projects/`：当前阶段、验证、阻塞、决定与下一步。
- 历史 / 证据：引用、Commit、测试和文档；仅在需要时查询。

禁止保存密码、Device Token、Tailscale Auth Key、私钥、完整住址、证件或完整对话。

## Context Map

`context-map.yaml` 是权限边界。每条 route 声明最小读取范围和允许写入范围；closeout 只能修改当前 route 的 `write` 白名单。

可直接复制的 Agent 指令见 [Agent 提示词](AGENT_PROMPTS.md)，完整首次安装入口见[主安装向导](../../prompts/zh-CN/00-master-setup-wizard.md)。
