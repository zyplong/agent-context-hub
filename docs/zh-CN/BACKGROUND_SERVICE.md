# 后台运行与开机启动

[English](../BACKGROUND_SERVICE.md) | [简体中文](BACKGROUND_SERVICE.md)

需要运行两个相互独立的组件：

1. Tailscale 网络和可选的 `tailscale serve` 代理。
2. Node.js Agent Context Hub 服务。

Tailscale Serve **不会**保持 Node 服务存活，也不会在重启后自动启动它。

## 手动模式

适合开发、调试和直接查看日志：

```bash
cd /path/to/agent-context-hub
npm run build
npm run http:start
```

另开一个终端检查：

```bash
curl http://127.0.0.1:3000/healthz
```

关闭该终端可能会停止服务。

## 临时后台模式

仅用于短期测试：

```bash
nohup npm run http:start > /tmp/agent-context-hub.log 2>&1 &
```

检查端口和日志：

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
tail -n 100 /tmp/agent-context-hub.log
```

这不是能抵抗重启的服务管理方式。

## macOS：使用 LaunchAgent 自动启动

1. 先构建一次，并让仓库自带的启动脚本可执行。它会在启动时解析 Node 的绝对路径，并检查项目目录、`.env`、构建产物和可选私钥文件。

```bash
cd /path/to/agent-context-hub
npm run build
chmod +x scripts/start-http-service.sh
```

2. 创建 `~/Library/LaunchAgents/com.agent-context-hub.plist`，并替换 `PROJECT_PATH`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>com.agent-context-hub</string>
  <key>WorkingDirectory</key><string>PROJECT_PATH</string>
  <key>ProgramArguments</key>
  <array>
    <string>PROJECT_PATH/scripts/start-http-service.sh</string>
  </array>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>/tmp/agent-context-hub.out.log</string>
  <key>StandardErrorPath</key><string>/tmp/agent-context-hub.err.log</string>
</dict>
</plist>
```

3. 加载、重启和检查：

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.agent-context-hub.plist
launchctl kickstart -k gui/$(id -u)/com.agent-context-hub
launchctl print gui/$(id -u)/com.agent-context-hub
```

4. 停止或卸载：

```bash
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.agent-context-hub.plist
```

修改 plist 后，先 `bootout` 再重新 `bootstrap`。`.env` 放在项目目录中，并设置为仅所有者可读：`chmod 600 .env`。

查看服务日志：

```bash
tail -n 100 /tmp/agent-context-hub.out.log
tail -n 100 /tmp/agent-context-hub.err.log
```

如果 LaunchAgent 找不到 Node，可在 plist 中加入以下非敏感环境变量；绝对路径应来自真实的 `command -v node` 输出：

```xml
<key>EnvironmentVariables</key>
<dict>
  <key>PERSONAL_CONTEXT_NODE_BIN</key><string>/absolute/path/to/node</string>
</dict>
```

## 状态检查清单

```bash
curl http://127.0.0.1:3000/healthz
tailscale status
tailscale serve status
```

最后运行 MCP 客户端的真实 probe；OpenClaw 例子：`openclaw mcp doctor agent-context-hub --probe`。
