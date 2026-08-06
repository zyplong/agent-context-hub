# Tailscale guide

[English](TAILSCALE.md) | [简体中文](zh-CN/TAILSCALE.md)

Tailscale creates a private encrypted network (a **tailnet**) between your devices. It is optional, but it is a simple way to expose an MCP server to your own devices without opening a public port.

## Two credentials, two layers

| Credential | What it controls | Where it belongs |
| --- | --- | --- |
| Tailscale Auth Key | A device joining your tailnet | Tailscale admin console; never the Workspace or MCP config |
| Agent Context Hub Device Token | One agent or device calling `/mcp` | Server secret config and the specific client configuration |

They are not interchangeable. Network membership does not grant MCP access; a Device Token does not join a tailnet.

```text
Tailscale → may this device reach the private network?
Device Token → may this client call MCP?
context-map → which files may this route read or write?
```

## Install and join devices

1. Install Tailscale on macOS, Windows, or Linux from the official Tailscale download page.
2. Sign in to the same tailnet on the server machine and every client device.
3. On each device, run:

```bash
tailscale status
tailscale ip -4
```

Use a Tailscale Auth Key only for unattended device enrollment. Create it in the Tailscale admin console with the narrowest expiry, tags, and reuse policy needed; never paste it into Git, an Agent prompt, or `.env` for Agent Context Hub.

## Expose the local MCP server

Start Agent Context Hub locally first and confirm:

```bash
curl http://127.0.0.1:3000/healthz
```

Then publish the local port within your tailnet:

```bash
tailscale serve --bg 3000
tailscale serve status
```

The status output gives a tailnet-only HTTPS hostname. Clients use:

```text
https://YOUR_TAILSCALE_HOSTNAME/mcp
```

## Stop, inspect, and revoke

```bash
tailscale status
tailscale serve status
tailscale serve --https=443 off
tailscale logout
```

Use the Tailscale admin console to expire an Auth Key, remove a lost device, or disable a machine. Separately remove that machine's Hub Device Token from the server configuration and restart the Hub.

## Troubleshooting

- `Connection refused`: the Node MCP server is not listening; check `/healthz` first.
- `401`: the private network works but the Device Token is missing or wrong.
- `403`: the token can read but lacks write permission.
- Hostname cannot resolve: verify both devices are signed in to the same tailnet and run `tailscale status`.

For persistence, read [Background service](BACKGROUND_SERVICE.md). `tailscale serve --bg` preserves the proxy configuration, but it does not start the Node server after reboot.
