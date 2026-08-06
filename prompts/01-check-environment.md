# 01 — Check Environment

## Suitable for

Run this before any setup changes.

## Preconditions

No software installation or configuration change has been approved.

## Goal

Produce a read-only inventory of OS, CPU, shell, Node, npm, Git, GitHub CLI, Tailscale, Hub path, Vault path, current branch, HTTP port, `/healthz`, `/mcp`, and client MCP configuration location.

## Allowed operations

Inspect commands, versions, paths, service status, and existing configuration locations.

## Forbidden operations

Install software, start services, edit files, print `.env`, tokens, or private keys.

## Copyable prompt

```text
Inspect this environment only. Do not modify anything. Check OS, CPU, shell, Node, npm, Git, GitHub CLI login, Tailscale status, Hub/Vault paths, build state, HTTP port, `/healthz`, `/mcp`, and the current client's MCP configuration location. Report only observed facts and mask sensitive values.
```

## Success output

A table of observed values, command outcomes, and missing prerequisites.

## Failure output

A failed check with its exact command, error, and one safe next action.

## Acceptance criteria

Every requested item is either observed, unavailable, or explicitly not checked.

## Security notes

Do not reveal `.env`, tokens, private keys, or full secret-bearing configuration.

## Next entry

[02-create-workspace](./02-create-workspace.md)

