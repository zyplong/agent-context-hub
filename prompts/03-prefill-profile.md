# 03 — Prefill Profile

## Suitable for

Use after a private Vault exists.

## Preconditions

User has allowed reading selected sources.

## Goal

Create a reviewable draft from sourced facts without guessing.

## Allowed operations

Read only user-authorized documents, conversation context, and repositories; mark source and status for every item.

## Forbidden operations

Infer sensitive details, mark unconfirmed information as confirmed, or commit changes.

## Copyable prompt

```text
Read only authorized sources and prefill profile fields with source and status. Use confirmed, pending_confirmation, unknown, or conflicted. Do not guess. Put unconfirmed items in onboarding/PENDING_REVIEW.yaml, show a diff, and wait for confirmation before formal writes.
```

## Success output

A field table with value status and source, plus a proposed diff.

## Failure output

A list of unavailable or conflicting sources and no writes.

## Acceptance criteria

Every proposed fact has a source and correct status.

## Security notes

Do not store raw conversation logs or secrets.

## Next entry

[04-complete-onboarding](./04-complete-onboarding.md)

