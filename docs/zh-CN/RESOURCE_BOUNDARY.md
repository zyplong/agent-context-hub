# 资源边界与缺失上下文处理

[English](../RESOURCE_BOUNDARY.md) | [简体中文](RESOURCE_BOUNDARY.md)

Agent Context Hub 管理的是**跨 Agent 共享的执行上下文**，不是完整文档知识库。

## 什么应该进入 Hub

Hub 应保存能够帮助另一个 Agent 安全继续任务的、简洁且可版本追踪的上下文：

- 执行任务所需的用户或团队背景
- 项目当前状态、下一步、阻塞、决策和证据
- Agent 交接摘要
- 重要外部资料的引用
- 某个任务所需资料当前是可用、缺失还是不可访问
- 来源、权限和 workspaceRevision

## 什么不应该进入 Hub

Hub 不负责：

- 保存大型 PDF、数据集、媒体或二进制文件
- 文档切块
- Embedding（向量化）或向量索引
- 面向大规模语料的语义检索
- 替代 Google Drive、Notion、GitHub、对象存储或专门的 RAG 系统

大型原始资料应继续保存在原本负责它的系统中。Hub 只记录识别该资料、判断当前 Agent 是否能继续任务所需的元数据。

## Resource Registry（资源注册表）

Workspace 可以维护一个轻量级的 `resources/RESOURCE_REGISTRY.yaml`。

示例：

```yaml
resources:
  phenologymatch-paper:
    type: pdf
    title: PhenologyMatch Paper
    purpose:
      - thesis
      - methodology review
    location:
      type: google_drive
      uri: drive://example-id
    access: user_required
    status: available
    summary: 用于方法与实验验证的硕士研究论文。
    required_for:
      - 检查实验表格
      - 核对准确的方法细节
```

该注册表只保存元数据。不要把文档正文、chunks、Embedding、凭据或带签名的临时 URL 放进去。

## Context Sufficiency（上下文充分性）

Agent 在 bootstrap 一个任务时，应区分：

- `sufficient`：当前 Hub 上下文已经足够继续任务
- `insufficient`：某个必需的外部资料缺失或当前 Agent 无法访问

当上下文不足时，Agent 应明确告诉用户缺什么，并请求以下一种方式：

1. 用户把资料上传到当前 Agent 会话；
2. 用户授权当前 Agent 访问现有资料位置；
3. 使用已经拥有该资料的外部检索或 RAG 系统。

Hub 可以指出需要什么资料、资料在哪里，但不应因此默默变成知识库检索系统。

## Agent 交接示例

```text
Agent A
  ↓ closeout
Hub 保存：
- 当前状态
- 已验证结论
- 下一步
- 资源引用：paper-A
- 下一步详细分析需要 paper-A

Agent B
  ↓ bootstrap
Hub 告诉 Agent B：
- 已经知道什么
- 接下来做什么
- 需要 paper-A
- 当前客户端没有 paper-A

Agent B 再向用户请求上传 paper-A 或提供访问权限。
```

## 设计原则

> Agent Context Hub 应该知道**当前任务需要什么、已经知道什么、还缺什么**，但不应该试图持有所有原始资料。

这条边界让项目继续聚焦于共享上下文、Agent 交接、一致性、权限、Provenance（来源追踪）和 Memory Governance（记忆治理），同时保留与外部 RAG 系统集成的空间。
