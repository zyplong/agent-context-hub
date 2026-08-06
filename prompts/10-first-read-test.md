# 10 — First Read-only Test

## Suitable for

Use immediately after tool discovery.

## Preconditions

MCP is connected and a real Vault exists.

## Goal

Prove a read-only bootstrap without direct GitHub fallback.

## Allowed operations

Call context_routes and context_bootstrap; collect revision and sources.

## Forbidden operations

Call context_closeout, edit Vault files, or read GitHub directly instead of MCP.

## Copyable prompt

```text
Perform a read-only MCP test. Use context_routes, then context_bootstrap for general context or a selected project. Report discovered tools, selected project and route, workspaceRevision, source files, omitted/truncated content, and next actions. Do not call context_closeout or directly read GitHub.
```

## Success output

Tool discovery and bootstrap result with workspaceRevision.

## Failure output

Exact tool or route error, no writes.

## Acceptance criteria

MCP returns context and a revision without any write.

## Security notes

Do not disclose private content beyond what the user requested.

## Next entry

[11-cross-agent-sync-test](./11-cross-agent-sync-test.md)

