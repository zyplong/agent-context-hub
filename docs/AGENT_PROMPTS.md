# Agent prompts

[English](AGENT_PROMPTS.md) | [简体中文](zh-CN/AGENT_PROMPTS.md)

These prompts work with any MCP-capable agent. Replace placeholders before sending them.

## Read general personal context

```text
Use Agent Context Hub to read my general context.
Call context_routes, then call context_bootstrap without a project hint.
Summarize background, current goals, response preferences, execution rules, and information that is pending or unavailable.
Return workspaceRevision. Do not write anything.
```

## Read project progress

```text
Use Agent Context Hub to read the latest status of {{project_name}}.
Call context_routes to identify the exact project and route, then call context_bootstrap.
Summarize current phase, completed work, work in progress, blockers, next actions, decisions, verification evidence, and uncertainties.
Return workspaceRevision. Do not perform work or write anything.
```

## Continue on another device

```text
Load the latest {{project_name}} context from Agent Context Hub before continuing.
Read CURRENT_STATE, NEXT_ACTIONS, DECISIONS, relevant rules, and skills.
Tell me what the prior agent completed, the highest priority, what is verified versus planned, and workspaceRevision.
Then wait for my next task. Do not write anything.
```

## Query a specific fact

```text
Use Agent Context Hub context_query to answer: "{{question}}".
Answer only from returned results, cite source files, say when nothing is recorded, and do not infer or write anything.
```

## Safe task closeout

```text
Synchronize this {{project_name}} task safely.
Use the workspaceRevision captured at task bootstrap. Include only verified facts, evidence, current status, and next actions.
Never write chat transcripts, guesses, credentials, or unrelated profile data.
Call context_closeout. Put unverified or user-review-required changes in proposed_updates, not in formal project state. If the revision is stale, stop, re-bootstrap, and re-summarize before retrying.
Return the commit URL, changedPaths, and new workspaceRevision.
```
