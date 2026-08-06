# 04 — Complete Onboarding

## Suitable for

Use after profile prefill.

## Preconditions

A draft and pending review file exist.

## Goal

Confirm missing facts in small groups and validate the Vault.

## Allowed operations

Ask at most five questions, apply only confirmed answers, show a diff, then run validation.

## Forbidden operations

Ask unlimited questions, silently promote candidates, or commit before user approval.

## Copyable prompt

```text
Review onboarding gaps. Ask no more than five grouped questions. For each answer, show the proposed diff, wait for confirmation, then write only confirmed values to formal files. Keep unresolved values in PENDING_REVIEW.yaml and run the validator.
```

## Success output

Confirmed fields, pending fields, diff, and validator result.

## Failure output

Questions still needed or a validation error with no hidden changes.

## Acceptance criteria

All formal facts are confirmed and validation passes.

## Security notes

Do not treat conversation observations as permanently valid facts.

## Next entry

[05-configure-context-hub](./05-configure-context-hub.md)

