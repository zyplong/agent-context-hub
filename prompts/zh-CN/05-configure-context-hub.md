# 05 — 配置 Context Hub

## 适用场景

Vault 校验完成后。

## 前置条件

Hub 路径和 Vault 仓库已确定，用户批准配置修改。

## 目标

使用真实路径和最小权限配置 Hub。

## 允许操作

检查 package.json、.env.example、GitHub App、现有 .env；修改前备份。

## 禁止操作

发明环境变量、覆盖 .env、扩大 GitHub App 权限或提交秘密。

## 可直接复制的提示词

```text
使用检测到的真实路径和已有脚本配置 Hub。修改前检查并备份私有配置，展示准确目标并请求确认。适用时 npm ci，否则 npm install。运行 npm test、typecheck、build 和健康检查。不要输出或提交秘密。
```

## 成功输出格式

报告检测到的配置、掩码秘密状态、命令和健康结果。

## 失败输出格式

报告失败命令和一个安全诊断。

## 验收标准

构建/测试通过，配置未提交，权限最小。

## 安全注意事项

`.env` 与私钥永不进入 Git。

## 下一步入口

[06-configure-tailscale](./06-configure-tailscale.md)

