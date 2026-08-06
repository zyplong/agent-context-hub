# Agent Context Workspace Template

[English](README.md) | [简体中文](README.zh-CN.md)

这是配合 [Agent Context Hub](https://github.com/zyplong/agent-context-hub) 使用的、可安全复制的**私有上下文库模板**。

请把本目录复制到一个新的私有仓库，再替换其中的占位符；不要把复制后的私人 Vault 公开。

## 应保存的内容

- 稳定的回答偏好和已确认的项目事实。
- 当前项目状态、决策、证据和下一步。
- Agent 规则与可复用 Skill。
- 等待人工确认的候选更新。

## 不应保存的内容

- Token、密码、API Key、私钥或 `.env` 文件。
- 完整聊天记录。
- 被当成事实的未经验证结论。

## 开始使用

1. 阅读 [START_HERE.md](START_HERE.md)。
2. 只用已确认的信息填写 `profile/USER.md` 和 `profile/RESPONSE_PREFERENCES.md`。
3. 重命名 `projects/sample-project`，或创建你的第一个项目。
4. 修改 `context-map.yaml`，使 read/write 路径与真实文件一致。
5. 运行：

```bash
python3 scripts/validate_workspace.py
```

6. 保持仓库私有，再让 Agent Context Hub 连接它。

## 目录结构

```text
profile/       稳定个人事实与偏好
projects/      项目状态、证据与下一步
rules/         安全、证据和状态更新规则
skills/        可复用 Agent 流程
onboarding/    已确认与待确认的首次初始化字段
templates/     文档模板
context-map.yaml  MCP 读写白名单
```

## 候选更新

Agent 可以把不确定信息写入 `CANDIDATE_UPDATES.yaml`。只有经过人类确认的内容才能进入正式 profile 或项目状态。详见 [rules/STATE_UPDATE_POLICY.md](rules/STATE_UPDATE_POLICY.md)。

## 校验

```bash
python3 scripts/validate_workspace.py
python3 -m py_compile scripts/validate_workspace.py
git diff --check
```

## 许可证

[MIT](LICENSE)
