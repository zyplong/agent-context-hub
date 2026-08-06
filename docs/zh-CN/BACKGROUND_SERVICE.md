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

1. 找到 npm 路径：

```bash
command -v npm
```

2. 创建 `~/Library/LaunchAgents/com.agent-context-hub.plist`，并替换 `NPM_PATH` 和 `PROJECT_PATH`：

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
    <string>NPM_PATH</string><string>run</string><string>http:start</string>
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

## 状态检查清单

```bash
curl http://127.0.0.1:3000/healthz
tailscale status
tailscale serve status
```

最后运行 MCP 客户端的真实 probe；OpenClaw 例子：`openclaw mcp doctor agent-context-hub --probe`。
