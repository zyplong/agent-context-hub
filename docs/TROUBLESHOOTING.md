# Troubleshooting

[English](TROUBLESHOOTING.md) | [简体中文](zh-CN/TROUBLESHOOTING.md)

## `Connection refused`

The proxy can exist while the Node server is stopped.

```bash
curl http://127.0.0.1:3000/healthz
tailscale serve status
```

Start the Node service first, then restore the proxy if necessary:

```bash
npm run http:start
tailscale serve --bg 3000
```

## `401 Unauthorized`

The client is reaching the server, but its Device Token is absent, malformed, or revoked. Confirm that the client sends `Authorization: Bearer <device-token>` and that the exact device grant exists on the server. Never use a Tailscale Auth Key here.

## `403 Forbidden`

The Device Token can read but does not have the write permission required for `context_closeout`. Verify the device grant and write-device allowlist; do not add broad repository permissions as a workaround.

## Route unresolved or ambiguous

Call `context_routes` first. Send a precise `project_hint` using a documented project ID or alias, then use `route_hint` if a project has more than one route. Do not rely on prefix matching.

## Stale revision during closeout

Another Agent wrote newer context after the task started. Do not retry with the old revision. Call `context_bootstrap` again, review the newer state, then create a new factual closeout.

## The service disappears after restart

Use the LaunchAgent instructions in [Background service](BACKGROUND_SERVICE.md). `tailscale serve --bg` persists the proxy configuration but does not launch the Node server.

## Validate the data layer

Run this inside the private Workspace:

```bash
python3 scripts/validate_workspace.py
```

Fix missing files, placeholders, invalid context-map paths, duplicate aliases, or write-policy errors before connecting Agents.
