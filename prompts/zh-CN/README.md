# 提示词包

[English](../README.md) | [简体中文](README.md)

这套提示词用于让任意可执行、支持 MCP 的 Agent 分阶段完成安全部署。它适用于 Codex、Claude Code、Hermes、OpenClaw 和其他 MCP 客户端，但不会假设某个客户端的配置路径。

请按顺序使用。每份提示词只处理一个阶段；出现失败或需要用户确认时立即停止。

| 步骤 | 提示词 |
| --- | --- |
| 0 | [主安装向导](00-master-setup-wizard.md) |
| 1 | [检查环境](01-check-environment.md) |
| 2 | [创建工作区](02-create-workspace.md) |
| 3 | [预填 Profile](03-prefill-profile.md) |
| 4 | [完成 Onboarding](04-complete-onboarding.md) |
| 5 | [配置 Hub](05-configure-context-hub.md) |
| 6 | [配置 Tailscale](06-configure-tailscale.md) |
| 7 | [创建设备 Token](07-create-device-token.md) |
| 8 | [生成客户端配置](08-generate-client-config.md) |
| 9 | [注册 MCP](09-register-mcp.md) |
| 10 | [首次只读测试](10-first-read-test.md) |
| 11 | [跨 Agent 同步测试](11-cross-agent-sync-test.md) |
| 12 | [故障排查](12-troubleshooting.md) |

不要把秘密粘贴到提示词中、提交到 GitHub，或把单元测试当作多设备验收。
