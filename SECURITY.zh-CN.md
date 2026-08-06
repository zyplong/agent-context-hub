# 安全说明

[English](SECURITY.md) | [简体中文](SECURITY.zh-CN.md)

## 不要把私人数据放入本公开仓库

不得提交真实 `.env`、Device Token、GitHub App 私钥、GitHub Installation ID、个人 Workspace 导出、网络主机名或个人档案。

个人数据应位于单独的私有 Context Vault（例如 `my-private-context-vault`）仓库中。GitHub App 只安装到该私有仓库。

## Token

- 每台设备或每个 Agent 使用独立随机 Token。
- 默认只授予 `context:read`；仅可信设备可获得 closeout 写入权限。
- Token 保存于系统钥匙串、部署 Secret 管理器或仅所有者可读的未跟踪文件。
- 撤销设备时，移除其授权并重启服务。

## 写入边界

`context_closeout` 只可修改当前 route `write` 列表中明确允许的路径，不能写 profile、rules、凭据或任意文件。

## 漏洞报告

不要在公开 Issue 中包含秘密或利用细节。请私下联系维护者，并仅提供复现问题所需的最少信息。
