# Workspace setup

[English](WORKSPACE_SETUP.md) | [简体中文](zh-CN/WORKSPACE_SETUP.md)

The Workspace is the private **data and facts layer**. Agent Context Hub only reads and synchronizes it; it is not a second database and must not become a chat archive.

## Initialize before deploying MCP

1. Copy the public `templates/agent-context-workspace` directory from Agent Context Hub.
2. Create a new private repository from that template.
3. Ask an Agent to follow `ONBOARDING_PROMPT.md`.
4. Let it prefill only sourced facts, ask grouped questions for gaps, and place uncertain facts in `onboarding/PENDING_REVIEW.yaml`.
5. Review the draft yourself.
6. Write only `confirmed` entries into `profile/`, `projects/`, and `rules/`.
7. Run `python3 scripts/validate_workspace.py`.
8. Commit to the private repository before deploying the Hub.

## Three information layers

- `profile/`: stable background, goals, response preferences, and device notes.
- `projects/`: current phase, verification, blockers, decisions, and next actions.
- history/evidence: references, commits, tests, and documents queried only when needed.

Do not persist passwords, Device Tokens, Tailscale Auth Keys, private keys, full addresses, identity documents, or entire conversations.

## Context map

`context-map.yaml` is the policy boundary. Each route declares minimum reads and permitted writes. A closeout can only change paths under the active route's `write` list.

See [Agent prompts](AGENT_PROMPTS.md) for ready-to-copy agent instructions.
