# Prompt Pack

[English](README.md) | [简体中文](zh-CN/README.md)

These prompts guide any execution-capable MCP agent through a safe, observable setup. They work conceptually with Codex, Claude Code, Hermes, OpenClaw, and other MCP clients, but never assume a client-specific configuration path.

Use them in order. Each prompt is deliberately one phase only; stop when a phase fails or requires user confirmation.

| Step | Prompt |
| --- | --- |
| 0 | [Master setup wizard](00-master-setup-wizard.md) |
| 1 | [Check environment](01-check-environment.md) |
| 2 | [Create workspace](02-create-workspace.md) |
| 3 | [Prefill profile](03-prefill-profile.md) |
| 4 | [Complete onboarding](04-complete-onboarding.md) |
| 5 | [Configure Hub](05-configure-context-hub.md) |
| 6 | [Configure Tailscale](06-configure-tailscale.md) |
| 7 | [Create a device token](07-create-device-token.md) |
| 8 | [Generate client config](08-generate-client-config.md) |
| 9 | [Register MCP](09-register-mcp.md) |
| 10 | [First read test](10-first-read-test.md) |
| 11 | [Cross-agent sync test](11-cross-agent-sync-test.md) |
| 12 | [Troubleshooting](12-troubleshooting.md) |

Do not paste secrets into prompts, commit secrets, or treat unit tests as multi-device acceptance evidence.
