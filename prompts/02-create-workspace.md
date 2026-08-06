# 02 — Create Private Context Vault

## Suitable for

Use after environment inspection passes.

## Preconditions

User has approved creating or selecting a private repository.

## Goal

Create or locate one private Context Vault using the embedded template.

## Allowed operations

Inspect repository existence, copy only `templates/agent-context-workspace`, and create a private repository after approval.

## Forbidden operations

Publish a vault, overwrite an existing repository, copy secrets, or guess repository details.

## Copyable prompt

```text
Create or locate my private Context Vault using the embedded workspace template. First inspect the chosen path and repository name. Before any creation or overwrite, show the exact target and ask for confirmation. Keep only generic template files; do not copy `.env`, keys, or personal files. Run the template validator after creation.
```

## Success output

Repository path, privacy state, validator result, and next onboarding file.

## Failure output

Observed blocker, exact target that was not modified, and next safe action.

## Acceptance criteria

A private repository exists and its validator passes.

## Security notes

Confirm privacy before creating; never expose personal data.

## Next entry

[03-prefill-profile](./03-prefill-profile.md)

