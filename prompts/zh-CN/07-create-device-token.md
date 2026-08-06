# 07 — 创建设备 Token

## 适用场景

为一个明确客户端配置后。

## 前置条件

用户批准创建 Token；写权限需要单独确认。

## 目标

加入独立、可撤销、默认只读的设备授权。

## 允许操作

检查已有 deviceId，生成强 Token，备份配置，仅修改目标设备。

## 禁止操作

复用 Token、多次输出、未经确认授予写权限或提交 .env。

## 可直接复制的提示词

```text
为设备 <DEVICE_ID> 创建唯一 Token。先检查已有设备 ID，不输出 Token。默认 context:read；增加 context:write 前必须明确确认。备份配置、生成随机 Token，只显示一次，此后只显示掩码。测试缺 Token 的 401、读取成功及写权限结果。
```

## 成功输出格式

报告设备 ID、掩码指纹、权限、备份位置和测试结果。

## 失败输出格式

说明未修改原因和权限/配置阻塞。

## 验收标准

Token 唯一、权限符合预期、无秘密提交。

## 安全注意事项

Hub Device Token 不等于 Tailscale Auth Key。

## 下一步入口

[08-generate-client-config](./08-generate-client-config.md)

