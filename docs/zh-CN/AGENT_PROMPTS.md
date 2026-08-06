# Agent 提示词

[English](../AGENT_PROMPTS.md) | [简体中文](AGENT_PROMPTS.md)

以下提示词适用于任何支持 MCP 的 Agent。发送前替换占位符。

## 读取通用个人信息

```text
请通过 Agent Context Hub 读取我的通用上下文。
调用 context_routes，再调用不带项目 hint 的 context_bootstrap。
总结基本背景、当前目标、回答偏好、执行规则，以及待确认或未读取到的信息。
返回 workspaceRevision；不要写入任何内容。
```

## 读取项目进度

```text
请通过 Agent Context Hub 读取 {{project_name}} 的最新状态。
调用 context_routes 确认准确的项目和 route，再调用 context_bootstrap。
总结当前阶段、已完成、进行中、阻塞、下一步、决策、验证证据和不确定项。
返回 workspaceRevision；不要执行任务或写回。
```

## 跨设备继续项目

```text
请在继续前从 Agent Context Hub 加载 {{project_name}} 的最新上下文。
读取 CURRENT_STATE、NEXT_ACTIONS、DECISIONS、相关规则和 Skills。
告诉我上一个 Agent 完成了什么、最高优先级、哪些已验证、哪些只是计划，以及 workspaceRevision。
之后等待我的下一步任务；不要写回。
```

## 查询具体事实

```text
请使用 Agent Context Hub 的 context_query 回答：“{{question}}”。
只根据返回结果回答，标注来源文件；没有记录就说明未找到；不要推测，也不要写回。
```

## 任务结束安全 closeout

```text
请安全同步本次 {{project_name}} 任务。
使用任务 bootstrap 时保存的 workspaceRevision。只包含已验证事实、证据、当前状态和下一步。
不要写入聊天记录、猜测、凭据或无关个人档案。
调用 context_closeout；未验证或需要用户复核的变化放入 proposed_updates，不要写进正式项目状态。若 revision 过期，停止写入，重新 bootstrap 并重新整理后再试。
返回 commit URL、changedPaths 和新的 workspaceRevision。
```
