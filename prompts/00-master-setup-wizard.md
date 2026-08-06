# Master Setup Wizard

## Suitable for

Any execution-capable MCP agent. Use it when setting up Agent Context Hub for the first time.

## Preconditions

- The user has chosen a private Context Vault repository.
- The user can approve installations, secret creation, configuration edits, and service startup.

## Goal

Finish one verified phase at a time and produce the real MCP endpoint, per-device client configuration, and a first read-only test result.

## Allowed operations

- Inspect the environment and existing configuration.
- Make a change only after reporting the exact target and receiving confirmation.
- Run validation commands and report their raw outcome concisely.

## Forbidden operations

- Guess paths, ports, URLs, repository names, device names, or tokens.
- Print `.env`, private keys, access tokens, or complete secret values.
- Commit private data or modify the private Vault before user confirmation.
- Treat unit tests as proof of cross-device operation.

## Copyable prompt

```text
Act as the Agent Context Hub setup wizard. Execute exactly one phase at a time in this order:
1. check environment; 2. locate or create a private Context Vault; 3. prefill only sourced profile fields;
4. collect missing onboarding facts; 5. configure Hub; 6. configure private networking;
7. create a per-device token; 8. generate client configuration; 9. register MCP;
10. run a read-only test; 11. run cross-agent synchronization and stale-revision tests.

Before every change, show the exact target and ask for confirmation. Never guess a path, URL, port, token, repository, or client configuration format. Never print secrets. Stop immediately on failure.

For each phase output: Actual result, Actions performed, Validation result, Failure reason if any, and Next step.
Start with phase 1 only.
```

## Success output

```text
Phase: <number and name>
Actual result: <observed facts>
Actions performed: <commands or edits>
Validation: PASS / NOT RUN
Next step: <one next phase>
```

## Failure output

```text
Phase: <number and name>
Actual result: FAILED
Reason: <observed error>
Safe next action: <one diagnostic or user decision>
```

## Acceptance criteria

Each phase has a real command result or explicit user confirmation. No secret is printed or committed.

## Security notes

Keep Tailscale credentials separate from Hub device tokens. Keep the Vault private.

## Next entry

[01-check-environment.md](01-check-environment.md)
