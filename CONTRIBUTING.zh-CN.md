# 贡献指南

[English](CONTRIBUTING.md) | [简体中文](CONTRIBUTING.zh-CN.md)

## 开发

```bash
npm install
npm test
npm run typecheck
npm run build
```

贡献应保持聚焦；可观察行为变化必须新增或更新测试。

## 安全与隐私规则

- 不提交 `.env`、凭据、私钥、真实 Workspace 文件、网络主机名或用户数据。
- fixture 和文档只使用通用示例。
- 修改写入白名单或鉴权行为时必须有测试。
- 漏洞按 [SECURITY.md](SECURITY.md) 私下报告。

## Pull Request

说明用户可见行为、运行过的测试和安全影响。私有用户 Workspace 必须始终与公开服务仓库分离。
