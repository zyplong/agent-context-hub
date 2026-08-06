# 09 — Register MCP

## Suitable for

Use once a client config has been generated.

## Preconditions

User has approved the exact client configuration change.

## Goal

Register the remote MCP and prove tool discovery.

## Allowed operations

Apply only the identified config edit, reload or restart as required, and run a live probe.

## Forbidden operations

Modify unrelated client settings, bypass authentication, or claim success without probe.

## Copyable prompt

```text
Register the generated Agent Context Hub MCP configuration for this client. Show the exact config target, ask confirmation, apply only that change, reload/restart as required, and run a live probe. Report whether all five tools are discovered.
```

## Success output

Configuration target, reload action, probe output summary, and tool names.

## Failure output

Exact connection/auth/configuration failure and one safe next step.

## Acceptance criteria

context_routes, context_bootstrap, context_query, context_closeout, and context_review_candidate are discovered.

## Security notes

Keep the token masked in reports.

## Next entry

[10-first-read-test](./10-first-read-test.md)
