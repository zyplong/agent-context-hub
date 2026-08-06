# 11 — 跨 Agent 同步测试

## 适用场景

两个独立客户端都配置完成后。

## 前置条件

各自使用独立 Token，且用户批准对 context-sync-test 写入。

## 目标

验证 A→B→A 同步、独立 Commit 与 stale 拒绝。

## 允许操作

只使用 context-sync-test，记录 revision、Commit URL 和 changedPaths。

## 禁止操作

修改 Profile/无关项目、复用 Token 或伪造结果。

## 可直接复制的提示词

```text
使用专用 context-sync-test 做真实跨 Agent 测试：客户端 A bootstrap 得到 A，closeout 得到 B；客户端 B bootstrap 确认 B，再 closeout 得到 C；客户端 A bootstrap 确认 C；最后用旧 revision B 写入，必须被拒绝，然后重新 bootstrap。记录掩码 URL、工具、revision、Commit URL、changedPaths 和失败。
```

## 成功输出格式

输出两客户端测试表和 stale 拒绝证据。

## 失败输出格式

指出失败的具体步骤且不写无关内容。

## 验收标准

双方能看到对方 Commit，旧 revision 被拒绝。

## 安全注意事项

这是 Live 验收，不可用单元测试替代。

## 下一步入口

[12-troubleshooting](./12-troubleshooting.md)

