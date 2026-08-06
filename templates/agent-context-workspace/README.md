# Agent Context Workspace Template

[English](README.md) | [简体中文](README.zh-CN.md)

This is a safe, generic starter for a **private context vault** used with [Agent Context Hub](https://github.com/zyplong/agent-context-hub).

Copy this directory into a new private repository, then replace only the placeholders. Do not make your copied vault public.

## What belongs here

- Stable communication preferences and project facts.
- Current project state, decisions, evidence, and next actions.
- Agent rules and task skills.
- Candidate updates awaiting human confirmation.

## What never belongs here

- Tokens, passwords, API keys, private keys, or `.env` files.
- Raw chat transcripts.
- Unverified claims presented as facts.

## Start here

1. Read [START_HERE.md](START_HERE.md).
2. Fill in `profile/USER.md` and `profile/RESPONSE_PREFERENCES.md` with confirmed information only.
3. Rename `projects/sample-project` or add your own first project.
4. Update `context-map.yaml` so its read and write paths match real files.
5. Run:

```bash
python3 scripts/validate_workspace.py
```

6. Keep the repository private and connect Agent Context Hub to it.

## Structure

```text
profile/       stable user facts and preferences
projects/      current project state, evidence, next actions
rules/         safety, evidence, and update rules
skills/        reusable Agent procedures
onboarding/    confirmed and pending onboarding fields
templates/     starter documents
context-map.yaml  MCP read/write allowlist
```

## Candidate updates

Agents may propose uncertain information in `CANDIDATE_UPDATES.yaml`. Only a human-confirmed item should become a formal profile or project fact. See [rules/STATE_UPDATE_POLICY.md](rules/STATE_UPDATE_POLICY.md).

## Validation

```bash
python3 scripts/validate_workspace.py
python3 -m py_compile scripts/validate_workspace.py
git diff --check
```

## License

[MIT](LICENSE)
