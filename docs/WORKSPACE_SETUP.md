# Workspace setup

[English](WORKSPACE_SETUP.md) | [简体中文](zh-CN/WORKSPACE_SETUP.md)

The Workspace is the private **data and facts layer**. Agent Context Hub only reads and synchronizes it; it is not a second database and must not become a chat archive.

## Initialize before deploying MCP

For a real first-time setup, start from [`prompts/00-master-setup-wizard.md`](../prompts/00-master-setup-wizard.md). Workspace initialization corresponds to phases 2 → 4. The old `ONBOARDING_PROMPT.md` file is no longer part of the current flow.

1. Use the public `templates/agent-context-workspace` directory from Agent Context Hub.
2. Create a new private repository from that template.
3. Follow [`02-create-workspace.md`](../prompts/02-create-workspace.md) to locate or create the private Workspace.
4. Follow [`03-prefill-profile.md`](../prompts/03-prefill-profile.md) to prefill only sourced profile facts.
5. Follow [`04-complete-onboarding.md`](../prompts/04-complete-onboarding.md) to collect missing facts; place uncertain items in `onboarding/PENDING_REVIEW.yaml`.
6. Review the draft yourself. Write only `confirmed` entries into `profile/`, `projects/`, and `rules/`.
7. Run `python3 scripts/validate_workspace.py`.
8. Commit to the private repository before deploying the Hub.

> `templates/agent-context-workspace` is a public template. Do not put real personal data into that directory inside the public Hub repository. Real data belongs in your own private Workspace repository.

## Three information layers

- `profile/`: stable background, goals, response preferences, and device notes.
- `projects/`: current phase, verification, blockers, decisions, and next actions.
- history/evidence: references, commits, tests, and documents queried only when needed.

Do not persist passwords, Device Tokens, Tailscale Auth Keys, private keys, full addresses, identity documents, or entire conversations.

## Context map

`context-map.yaml` is the policy boundary. Each route declares minimum reads and permitted writes. A closeout can only change paths under the active route's `write` list.

See [Agent prompts](AGENT_PROMPTS.md) for ready-to-copy agent instructions, and use the [Master Setup Wizard](../prompts/00-master-setup-wizard.md) as the complete first-install entry point.
