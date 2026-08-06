# 03 — 预填 Profile

## 适用场景

私有 Vault 已存在后。

## 前置条件

用户已授权读取指定来源。

## 目标

从有来源的信息创建可审核草稿，不猜测。

## 允许操作

只读取授权文档、对话上下文和仓库，给每项标记来源和状态。

## 禁止操作

推测敏感信息、把未确认内容标为 confirmed 或直接提交。

## 可直接复制的提示词

```text
只从已授权来源预填 Profile。每项使用 confirmed、pending_confirmation、unknown 或 conflicted，并记录来源。不要猜测。未确认内容写入 onboarding/PENDING_REVIEW.yaml；先展示 Diff，确认后才能写正式文件。
```

## 成功输出格式

输出字段、状态、来源和建议 Diff。

## 失败输出格式

列出缺失或冲突来源，且不写入。

## 验收标准

每条建议事实都有来源和准确状态。

## 安全注意事项

不保存原始聊天记录和秘密。

## 下一步入口

[04-complete-onboarding](./04-complete-onboarding.md)

