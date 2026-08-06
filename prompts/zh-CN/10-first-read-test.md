# 10 — 首次只读测试

## 适用场景

工具发现成功后立即执行。

## 前置条件

MCP 已连接且有真实 Vault。

## 目标

只通过 MCP 完成一次 bootstrap。

## 允许操作

调用 context_routes 与 context_bootstrap，保存 revision 和来源。

## 禁止操作

调用 closeout、修改 Vault 或直接读 GitHub 替代 MCP。

## 可直接复制的提示词

```text
执行只读 MCP 测试。调用 context_routes，然后对通用或指定项目调用 context_bootstrap。报告工具、项目、路由、workspaceRevision、来源文件、截断内容和下一步。不得调用 context_closeout 或直接读取 GitHub。
```

## 成功输出格式

报告工具发现与带 workspaceRevision 的 bootstrap 结果。

## 失败输出格式

报告准确工具或路由错误，且不写入。

## 验收标准

MCP 返回上下文和 revision，没有任何写入。

## 安全注意事项

不要披露超过用户要求的私人内容。

## 下一步入口

[11-cross-agent-sync-test](./11-cross-agent-sync-test.md)

