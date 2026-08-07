# Agent 提示词

[English](../AGENT_PROMPTS.md) | [简体中文](AGENT_PROMPTS.md)

以下提示词适用于任何支持 MCP 的 Agent。发送前替换占位符。

## 读取通用个人信息

```text
请通过 Agent Context Hub 读取我的通用上下文。
调用 context_routes，再调用不带项目 hint 的 context_bootstrap。
总结基本背景、当前目标、回答偏好、执行规则、资源引用，以及待确认或未读取到的信息。
返回 workspaceRevision；不要写入任何内容。
```

## 读取项目进度

```text
请通过 Agent Context Hub 读取 {{project_name}} 的最新状态。
调用 context_routes 确认准确的项目和 route，再调用 context_bootstrap。
总结当前阶段、已完成、进行中、阻塞、下一步、决策、验证证据、不确定项，以及下一步任务需要的资源引用。
返回 workspaceRevision；不要执行任务或写回。
```

## 跨设备继续项目

```text
请在继续前从 Agent Context Hub 加载 {{project_name}} 的最新上下文。
读取 CURRENT_STATE、NEXT_ACTIONS、DECISIONS、相关规则、Skills，以及当前 route 暴露的资源元数据。
告诉我上一个 Agent 完成了什么、最高优先级、哪些已验证、哪些只是计划、workspaceRevision，以及当前上下文是否足够执行下一步。
如果必需的外部资料缺失或当前 Agent 无法访问，不要猜测资料内容。明确告诉我缺少什么，并请求我上传该资料、授权访问现有位置，或使用已经拥有该资料的外部检索 / RAG 系统。
之后等待我的下一步任务；不要写回。
```

## 查询具体事实

```text
请使用 Agent Context Hub 的 context_query 回答：“{{question}}”。
只根据返回结果回答，标注来源文件；没有记录就说明未找到；不要推测，也不要写回。
```

## 处理任务资料缺失

```text
请使用 Agent Context Hub 判断当前上下文是否足够执行 {{task}}。
读取相关项目状态和 Resource Registry（资源注册表）元数据。
如果足够，列出支持继续执行的上下文。
如果不足，逐项列出缺失或不可访问的外部资料、为什么需要，以及需要哪种访问方式。
不要把大型原始资料上传进 Agent Context Hub，不要猜测资料内容，也不要把 Hub 当成 RAG 存储系统。
```

## 任务结束安全 closeout

```text
请安全同步本次 {{project_name}} 任务。
使用任务 bootstrap 时保存的 workspaceRevision。只包含已验证事实、证据、当前状态、下一步，以及确实影响后续工作的简洁外部资源引用。
不要写入聊天记录、猜测、凭据、原始资料正文、Embedding 或无关个人档案。
调用 context_closeout；未验证或需要用户复核的变化放入 proposed_updates，不要写进正式项目状态。若 revision 过期，停止写入，重新 bootstrap 并重新整理后再试。
返回 commit URL、changedPaths 和新的 workspaceRevision。
```
