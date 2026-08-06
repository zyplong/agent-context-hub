# 01 — 检查环境

## 适用场景

开始任何安装前。

## 前置条件

尚未批准修改配置。

## 目标

只读盘点系统、Node/npm/Git/GitHub CLI/Tailscale、Hub/Vault 路径、端口、healthz、mcp 与客户端配置位置。

## 允许操作

只运行检查命令。

## 禁止操作

安装软件、启动服务、编辑文件、输出 .env 或秘密。

## 可直接复制的提示词

```text
只检查当前环境，不作任何修改。检查系统、CPU、Shell、Node、npm、Git、GitHub CLI 登录、Tailscale、Hub/Vault 路径、构建状态、HTTP 端口、/healthz、/mcp 和当前客户端 MCP 配置位置。只报告真实观察结果，掩码敏感值。
```

## 成功输出格式

表格列出实际值、命令结果和缺失前置条件。

## 失败输出格式

给出失败命令、真实错误与一个安全下一步。

## 验收标准

每项都标记为已观察、不可用或未检查。

## 安全注意事项

不得输出 .env、Token 或私钥。

## 下一步入口

[02-create-workspace](./02-create-workspace.md)

