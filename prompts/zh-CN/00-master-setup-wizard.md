# 主安装向导

## 适用场景

首次为任意支持 MCP 的执行型 Agent 配置 Agent Context Hub。

## 前置条件

- 用户准备使用一个**私有** Context Vault / Workspace；该仓库可以已经存在，也可以在阶段 2 创建。
- 用户能确认安装、创建密钥、修改配置和启动服务。
- 如果本机已经存在 Agent Context Hub 的本地 checkout，应先验证并复用，不要默认再次 clone。

## 目标

每次只完成一个经过验证的阶段，最终获得真实私有 Workspace、真实 MCP URL、每设备客户端配置、首次只读测试结果和跨 Agent 同步测试结果。

## 正式安装与 Demo 边界

`templates/agent-context-workspace` 只能作为公开模板或本地 Demo / Smoke Test（演示 / 冒烟测试）数据源。**不得把它直接当作用户的真实 Workspace，不得向其中写入真实个人信息。**

如果用户说“第一次安装并使用这个项目”“帮我安装这个项目”等，而没有明确要求 Demo，应默认进入本向导的正式安装流程，而不是仅注册一个指向示例模板的本地 Demo MCP。

## 允许操作

- 检查环境、已有本地 checkout 和已有配置。
- 已有 checkout 验证正确后直接复用。
- 每次修改前报告准确目标并取得确认。
- 运行校验命令并简洁报告真实结果。

## 禁止操作

- 猜测路径、端口、URL、仓库名、设备名或 Token。
- 在已经存在可用 checkout 时无理由重复 clone。
- 输出 `.env`、私钥、访问 Token 或完整密钥。
- 未经确认修改私有 Vault 或提交私有数据。
- 把公开示例 Workspace 当成正式用户 Workspace。
- 将单元测试、本地 Demo 或示例读取当作跨设备 / 跨 Agent 运行证明。

## 可直接复制的提示词

```text
你是 Agent Context Hub 安装向导。用户要求“第一次安装并使用”时，默认执行正式安装，不要把公开示例 Workspace 当成用户的真实 Workspace，也不要只完成本地 Demo 就宣布安装完成。

一次只能执行一个阶段，顺序为：
1 检查环境与已有本地 checkout；2 定位或创建私有 Context Vault；3 只预填有来源的 Profile 字段；
4 收集缺失 Onboarding 信息；5 配置 Hub；6 配置私有网络；7 创建每设备 Token；
8 生成客户端配置；9 注册 MCP；10 首次只读测试；11 跨 Agent 同步和 stale revision 测试。

如果本机已有正确的 Agent Context Hub checkout，验证后复用，不要重复 clone。每次修改前都展示准确目标并请求确认。不得猜测路径、URL、端口、Token、仓库或客户端配置格式。不得输出秘密。任一步失败立即停止。

每阶段输出：实际结果、执行内容、验证结果、失败原因（如有）、下一步。
现在只执行第 1 阶段。
```

## 成功输出格式

```text
阶段：<编号和名称>
实际结果：<观察到的事实>
执行内容：<命令或修改>
验证：PASS / NOT RUN
下一步：<一个阶段>
```

## 失败输出格式

```text
阶段：<编号和名称>
实际结果：FAILED
原因：<真实错误>
安全下一步：<一个诊断或用户决定>
```

## 验收标准

每个阶段必须有真实命令结果或明确用户确认；不输出、不提交秘密。只有完成阶段 10 才能称为该客户端首次真实读取成功；只有完成阶段 11 才能称为跨 Agent 同步路径通过。

## 安全注意事项

Tailscale 凭据与 Hub Device Token 是不同东西；Vault 必须保持私有。公开模板中不得保存真实个人资料。

## 下一步入口

[01-check-environment.md](01-check-environment.md)
