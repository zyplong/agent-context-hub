# 06 — 配置 Tailscale

## 适用场景

本地 Hub 健康后。

## 前置条件

安装或登录可能需要用户确认。

## 目标

只在 tailnet 内暴露 MCP，并使用真实命令输出 URL。

## 允许操作

检查安装、登录、设备、Tailnet、IP、MagicDNS、Serve 和本地健康。

## 禁止操作

使用 Funnel、暴露公网、把 Auth Key 写入 Hub 配置或猜 URL。

## 可直接复制的提示词

```text
先检查 Tailscale 与本地 MCP 健康。修改前报告安装、登录、设备、Tailnet、IP、MagicDNS 和 Serve 状态。获批后仅配置 tailnet Serve，使用真实输出得出 URL，再经 URL 验证健康。不得使用 Funnel。
```

## 成功输出格式

输出真实 tailnet MCP URL、健康结果和停止命令。

## 失败输出格式

输出网络错误和一个安全下一步。

## 验收标准

远程健康通过且没有公网暴露。

## 安全注意事项

Tailscale Auth Key 不等于 Hub Device Token。

## 下一步入口

[07-create-device-token](./07-create-device-token.md)

