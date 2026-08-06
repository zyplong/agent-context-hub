# 11 — Cross-agent Synchronization Test

## Suitable for

Use only with two separately configured clients and a dedicated test project.

## Preconditions

Both devices have unique tokens; user approved GitHub writes to context-sync-test.

## Goal

Verify A→B→A reading, distinct commits, and stale revision rejection.

## Allowed operations

Use only `context-sync-test`, capture revisions and commit URLs, and re-bootstrap after stale rejection.

## Forbidden operations

Modify profile or unrelated projects, reuse tokens, or fabricate a result.

## Copyable prompt

```text
Run a real cross-agent test using only project context-sync-test. Client A bootstrap revision A, then closeout revision B. Client B bootstrap and confirm B, then closeout revision C. Client A bootstrap and confirm C. Finally attempt a closeout from stale revision B; it must be rejected, then re-bootstrap. Record masked URL, tool discovery, revisions, commit URLs, changed paths, and failures.
```

## Success output

A test table for both clients and stale rejection evidence.

## Failure output

A precise step that failed and no unrelated writes.

## Acceptance criteria

Both clients observe each other's commits and stale writes are rejected.

## Security notes

This is live acceptance evidence; do not substitute unit tests.

## Next entry

[12-troubleshooting](./12-troubleshooting.md)

