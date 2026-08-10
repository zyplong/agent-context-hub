# Master Setup Wizard

## Suitable for

Any execution-capable MCP agent. Use it when setting up Agent Context Hub for the first time.

## Preconditions

- The user intends to use a **private** Context Vault / Workspace. That repository may already exist or may be created in phase 2.
- The user can approve installations, secret creation, configuration edits, and service startup.
- If a local Agent Context Hub checkout already exists, verify and reuse it instead of cloning another copy by default.

## Goal

Finish one verified phase at a time and produce a real private Workspace, real MCP endpoint, per-device client configuration, first read-only test result, and cross-Agent synchronization result.

## Real setup vs demo boundary

`templates/agent-context-workspace` is only a public starter template or local demo / smoke-test data source. **Do not use it directly as the user's real Workspace and do not write real personal data into it.**

If the user says “install and use this project for the first time”, “help me install this project”, or equivalent, and does not explicitly request a demo, default to this real setup wizard instead of stopping after a local demo MCP that points at the example template.

## Allowed operations

- Inspect the environment, existing local checkout, and existing configuration.
- Reuse an existing checkout after verifying it is the expected repository.
- Make a change only after reporting the exact target and receiving confirmation.
- Run validation commands and report their raw outcome concisely.

## Forbidden operations

- Guess paths, ports, URLs, repository names, device names, or tokens.
- Re-clone without reason when a usable checkout already exists.
- Print `.env`, private keys, access tokens, or complete secret values.
- Commit private data or modify the private Vault before user confirmation.
- Treat the public example Workspace as the user's real Workspace.
- Treat unit tests, a local demo, or example reads as proof of cross-device or cross-Agent operation.

## Copyable prompt

```text
Act as the Agent Context Hub setup wizard. When the user asks to install and use the project for the first time, default to the real setup flow. Do not treat the public example Workspace as the user's real Workspace, and do not declare the installation complete after only a local demo.

Execute exactly one phase at a time in this order:
1. check the environment and existing local checkout; 2. locate or create a private Context Vault; 3. prefill only sourced profile fields;
4. collect missing onboarding facts; 5. configure Hub; 6. configure private networking;
7. create a per-device token; 8. generate client configuration; 9. register MCP;
10. run a read-only test; 11. run cross-agent synchronization and stale-revision tests.

If the correct Agent Context Hub checkout already exists locally, verify and reuse it instead of cloning another copy. Before every change, show the exact target and ask for confirmation. Never guess a path, URL, port, token, repository, or client configuration format. Never print secrets. Stop immediately on failure.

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

Each phase has a real command result or explicit user confirmation. No secret is printed or committed. Only phase 10 proves the first real client read; only phase 11 proves the cross-Agent synchronization path.

## Security notes

Keep Tailscale credentials separate from Hub device tokens. Keep the Vault private. Never store real personal data in the public template.

## Next entry

[01-check-environment.md](01-check-environment.md)
