# Background service and startup

[English](BACKGROUND_SERVICE.md) | [简体中文](zh-CN/BACKGROUND_SERVICE.md)

Two components run independently:

1. Tailscale networking and optional `tailscale serve` proxy.
2. The Node.js Agent Context Hub server.

Tailscale Serve does **not** keep the Node server alive or start it after a reboot.

## Manual mode

Use this for development and visible logs:

```bash
cd /path/to/agent-context-hub
npm run build
npm run http:start
```

Check it in another terminal:

```bash
curl http://127.0.0.1:3000/healthz
```

Closing the terminal can stop the service.

## Short-lived background mode

Use only for a temporary test:

```bash
nohup npm run http:start > /tmp/agent-context-hub.log 2>&1 &
```

Inspect the process and log:

```bash
lsof -nP -iTCP:3000 -sTCP:LISTEN
tail -n 100 /tmp/agent-context-hub.log
```

This is not a reboot-safe service manager.

## macOS automatic startup with LaunchAgent

1. Find your npm path:

```bash
command -v npm
```

2. Create `~/Library/LaunchAgents/com.agent-context-hub.plist` and replace `NPM_PATH` and `PROJECT_PATH`:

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

3. Load and inspect it:

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.agent-context-hub.plist
launchctl kickstart -k gui/$(id -u)/com.agent-context-hub
launchctl print gui/$(id -u)/com.agent-context-hub
```

4. Stop or remove it:

```bash
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.agent-context-hub.plist
```

After edits, run `bootout` then `bootstrap` again. Keep `.env` beside the project and set its permission to owner-only (`chmod 600 .env`).

## Status checklist

```bash
curl http://127.0.0.1:3000/healthz
tailscale status
tailscale serve status
```

Then run the MCP client's live probe; for OpenClaw: `openclaw mcp doctor agent-context-hub --probe`.
