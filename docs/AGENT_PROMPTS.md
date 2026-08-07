# Agent prompts

[English](AGENT_PROMPTS.md) | [简体中文](zh-CN/AGENT_PROMPTS.md)

These prompts work with any MCP-capable agent. Replace placeholders before sending them.

## Read general personal context

```text
Use Agent Context Hub to read my general context.
Call context_routes, then call context_bootstrap without a project hint.
Summarize background, current goals, response preferences, execution rules, resource references, and information that is pending or unavailable.
Return workspaceRevision. Do not write anything.
```

## Read project progress

```text
Use Agent Context Hub to read the latest status of {{project_name}}.
Call context_routes to identify the exact project and route, then call context_bootstrap.
Summarize current phase, completed work, work in progress, blockers, next actions, decisions, verification evidence, uncertainties, and any referenced resources required for the next step.
Return workspaceRevision. Do not perform work or write anything.
```

## Continue on another device

```text
Load the latest {{project_name}} context from Agent Context Hub before continuing.
Read CURRENT_STATE, NEXT_ACTIONS, DECISIONS, relevant rules, skills, and resource metadata exposed by the route.
Tell me what the prior agent completed, the highest priority, what is verified versus planned, workspaceRevision, and whether the current context is sufficient for the next step.
If a required external resource is missing or inaccessible, do not guess its contents. Tell me exactly what resource is needed and ask me to upload it, grant access to its existing location, or use an external retrieval/RAG system that owns it.
Then wait for my next task. Do not write anything.
```

## Query a specific fact

```text
Use Agent Context Hub context_query to answer: "{{question}}".
Answer only from returned results, cite source files, say when nothing is recorded, and do not infer or write anything.
```

## Handle missing task resources

```text
Use Agent Context Hub to determine whether the current context is sufficient for {{task}}.
Read the relevant project state and Resource Registry metadata.
If sufficient, list the context that makes the task executable.
If insufficient, list each missing or inaccessible external resource, why it is required, and what access option is needed.
Do not upload large source documents into Agent Context Hub, do not invent their contents, and do not turn the Hub into a RAG store.
```

## Safe task closeout

```text
Synchronize this {{project_name}} task safely.
Use the workspaceRevision captured at task bootstrap. Include only verified facts, evidence, current status, next actions, and concise references to external resources that materially affect continuation.
Never write chat transcripts, guesses, credentials, source-document contents, embeddings, or unrelated profile data.
Call context_closeout. Put unverified or user-review-required changes in proposed_updates, not in formal project state. If the revision is stale, stop, re-bootstrap, and re-summarize before retrying.
Return the commit URL, changedPaths, and new workspaceRevision.
```
