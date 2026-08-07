# Resource boundary

[English](RESOURCE_BOUNDARY.md) | [简体中文](zh-CN/RESOURCE_BOUNDARY.md)

Agent Context Hub manages **shared operational context**, not full document knowledge bases.

## What belongs in the Hub

The Hub should store concise, versioned context that helps another agent continue work safely:

- user or team background needed for execution
- project state, next actions, blockers, decisions, and evidence
- task handoff summaries
- references to important external resources
- whether a required resource is available, missing, or inaccessible
- provenance, permissions, and workspace revision

## What does not belong in the Hub

The Hub is not responsible for:

- storing large PDFs, datasets, media, or binary artifacts
- chunking documents
- embeddings or vector indexes
- semantic retrieval over large corpora
- replacing Google Drive, Notion, GitHub, object storage, or a dedicated RAG system

Large source material should remain in the system that owns it. The Hub records only the metadata needed to identify the resource and decide whether the current agent can continue.

## Resource Registry

A workspace may maintain a lightweight `resources/RESOURCE_REGISTRY.yaml` file.

Example:

```yaml
resources:
  phenologymatch-paper:
    type: pdf
    title: PhenologyMatch Paper
    purpose:
      - thesis
      - methodology review
    location:
      type: google_drive
      uri: drive://example-id
    access: user_required
    status: available
    summary: Master's research paper used for methodology and experiment verification.
    required_for:
      - inspect experiment tables
      - verify exact methodology details
```

The registry is intentionally metadata-only. Do not place document contents, chunks, embeddings, credentials, or signed URLs in it.

## Context sufficiency

When an agent bootstraps a task, it should distinguish between:

- `sufficient`: the current Hub context is enough to continue
- `insufficient`: a required external resource is missing or inaccessible

When context is insufficient, the agent should tell the user exactly what is missing and request one of the following:

1. upload the resource to the current agent session;
2. grant the agent access to the existing resource location;
3. use an external retrieval or RAG system that already owns the resource.

The Hub may point to the resource, but it should not silently become the retrieval system itself.

## Agent handoff example

```text
Agent A
  ↓ closeout
Hub stores:
- current state
- verified conclusions
- next action
- resource reference: paper-A
- paper-A required for the next detailed step

Agent B
  ↓ bootstrap
Hub tells Agent B:
- what is already known
- what remains to do
- paper-A is required
- paper-A is not available to this client

Agent B asks the user to upload paper-A or provide access.
```

## Design rule

> Agent Context Hub should know **what context is needed, what is already known, and what is missing**. It should not try to own every source document.

This boundary keeps the project focused on shared context, handoff, consistency, permissions, provenance, and memory governance while allowing external RAG systems to integrate when needed.
