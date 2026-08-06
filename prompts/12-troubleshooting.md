# 12 — Troubleshooting

## Suitable for

Use when a real setup step fails.

## Preconditions

A symptom and relevant safe logs are available.

## Goal

Diagnose one failure without widening scope.

## Allowed operations

Run read-only checks and propose the smallest safe repair.

## Forbidden operations

Print secrets, reset repositories, delete configuration, or retry destructive actions blindly.

## Copyable prompt

```text
Diagnose this Agent Context Hub symptom: <SYMPTOM>. Check only the smallest relevant chain: client config, token authorization, network/Serve, local health, MCP endpoint, route map, GitHub App access, or service startup. Report symptom, likely causes, commands run, observed output, safe repair, verification command, and dangerous commands to avoid. Stop before any repair that needs confirmation.
```

## Success output

Symptom, evidence, ranked causes, safe repair, and verification command.

## Failure output

Insufficient evidence and the exact log or access needed.

## Acceptance criteria

The diagnosis identifies a reproducible boundary and a verified repair or clear blocker.

## Security notes

Never print .env, tokens, private keys, or use destructive Git commands.

## Next entry

[README](./README.md)

