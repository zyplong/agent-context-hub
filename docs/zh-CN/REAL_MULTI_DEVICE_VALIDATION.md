# 真实多设备验收

[English](../REAL_MULTI_DEVICE_VALIDATION.md) | [简体中文](REAL_MULTI_DEVICE_VALIDATION.md)

这是人工验收流程，不能用单元测试替代。只有两台真实设备、两个不同客户端 Token 和私有 Workspace 都成功完成后，才能记录为通过。

请使用专用测试路由 `context-sync-test`。不得借此修改真实个人档案、无关项目、Token、私钥或生产项目状态。

## 前置条件

1. 服务端设备正在运行 Hub，且 `npm run setup:check` 显示 `/healthz`、`/mcp` 可达。
2. 两台设备加入同一个 Tailnet，且没有启用 Tailscale Funnel。
3. GitHub App 只安装到测试用私有 Workspace；只有需要回写时才给 `Contents: Read and write`。
4. 每个客户端使用不同的设备 ID 和 Token。两者可读；仅本流程所需的两个测试客户端才可写。
5. 在私有 Workspace 新建临时 `context-sync-test` 路由，并使用独立的 `CURRENT_STATE.yaml`、`NEXT_ACTIONS.md`、`CANDIDATE_UPDATES.yaml`。`write` 白名单只能包含这三个测试文件。

## 需要收集的证据

将 [`reports/real-multi-device-validation.template.md`](../../reports/real-multi-device-validation.template.md) 复制到私有位置。只记录已掩码的 Endpoint/Token 标识、Revision、changedPaths 和 Commit URL。若其中含有私有仓库地址或用户信息，不得公开该完成报告。

## 流程

### 1. 服务端与网络

在服务端设备执行：

```bash
npm run setup:check
curl http://127.0.0.1:3000/healthz
tailscale status
tailscale serve status
```

将真实私有 MCP URL 记录在私有报告中；不要使用公网 Funnel URL。

### 2. 客户端 A：读取并回写

使用客户端 A（例如 OpenClaw）及其独立 Token：

1. 确认发现 `context_routes`、`context_bootstrap`、`context_query`、`context_closeout`、`context_review_candidate`。
2. 对 `context-sync-test` 调用 `context_bootstrap`，保存 **Revision A**。
3. 使用 Revision A 调用 `context_closeout`，只写入事实性摘要、证据和测试专用下一步。
4. 保存返回的 **Revision B**、Commit URL 和 `changedPaths`。

### 3. 客户端 B：读取客户端 A 的结果

使用客户端 B（例如 Codex）及另一个 Token：

1. Bootstrap 同一测试路由。
2. 确认得到 Revision B，且能看到客户端 A 的回写。
3. 使用 Revision B 回写一个新的测试专用更新。
4. 保存返回的 **Revision C**、Commit URL 和 `changedPaths`。

### 4. 客户端 A：读取客户端 B 的结果

客户端 A 再次 Bootstrap。确认得到 Revision C，并看到客户端 B 的状态/下一步。

### 5. 验证 stale revision 拒绝

客户端 A 故意使用旧 Revision B 回写。预期：

```text
isError: true
error.code: CONTEXT_CLOSEOUT_STALE
```

不要以旧 Revision 重试。先重新 Bootstrap、检查 Revision C，再决定是否真的需要新的回写。

## 验收标准

- 两台设备都发现五个 MCP 工具。
- 两端读取同一个私有 Workspace，并依次确认 Revision B、Revision C。
- GitHub 中有两条对应的测试 Commit。
- 使用旧 Revision B 的回写被拒绝。
- 只有测试路由白名单中的文件被修改。
- 个人档案、规则、无关项目、`.env`、Token 和私钥均未改动。
- 两端没有复用同一个 Device Token。

## 失败时

停止继续回写。将错误码、掩码 Endpoint、客户端/设备 ID、Revision 和失败步骤记录到私有报告。修改配置前，阅读[故障排查](TROUBLESHOOTING.md)及双语[跨 Agent 同步提示词](../../prompts/zh-CN/11-cross-agent-sync-test.md)。
