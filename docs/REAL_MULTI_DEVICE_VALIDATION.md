# Real multi-device validation

[English](REAL_MULTI_DEVICE_VALIDATION.md) | [简体中文](zh-CN/REAL_MULTI_DEVICE_VALIDATION.md)

This is a manual acceptance procedure, not a unit-test substitute. Do not record it as passed until two physical devices, two different client tokens, and the private Workspace are used successfully.

Use the dedicated test route `context-sync-test`. Never use this procedure to edit a real profile, unrelated project, token, private key, or production project state.

## Preconditions

1. The Hub service is running on the host device, and `npm run setup:check` reports `/healthz` and `/mcp` as reachable.
2. Both devices are logged into the same Tailnet; Tailscale Funnel is not enabled.
3. The GitHub App has access only to the test private Workspace and has `Contents: Read and write` only when closeout is enabled.
4. Each client has a different device ID and token. Both may read; grant write only to the two test clients required below.
5. Add a temporary `context-sync-test` route with a dedicated `CURRENT_STATE.yaml`, `NEXT_ACTIONS.md`, and `CANDIDATE_UPDATES.yaml` in the private Workspace. Its `write` allowlist must include only those three test files.

## Evidence to collect

Copy [`reports/real-multi-device-validation.template.md`](../reports/real-multi-device-validation.template.md) to a private location. Record only masked endpoint/token identifiers, revisions, changed paths, and commit URLs. Never publish the completed report if it contains private repository URLs or user data.

## Procedure

### 1. Host and network

On the service host:

```bash
npm run setup:check
curl http://127.0.0.1:3000/healthz
tailscale status
tailscale serve status
```

Record the actual private MCP URL in the private report. Do not use a public Funnel URL.

### 2. Client A bootstrap and closeout

Use Client A (for example, OpenClaw) with its unique token:

1. Confirm it discovers `context_routes`, `context_bootstrap`, `context_query`, `context_closeout`, and `context_review_candidate`.
2. Call `context_bootstrap` for `context-sync-test`; save **Revision A**.
3. Call `context_closeout` with Revision A, factual summary, evidence, and a test-only next action.
4. Save the returned **Revision B**, commit URL, and `changedPaths`.

### 3. Client B sees Client A's update

Use Client B (for example, Codex) with a different token:

1. Bootstrap the same test route.
2. Confirm it receives Revision B and sees Client A's closeout.
3. Close out a new test-only update using Revision B.
4. Save the returned **Revision C**, commit URL, and `changedPaths`.

### 4. Client A sees Client B's update

Bootstrap again from Client A. Confirm it receives Revision C and sees Client B's state/next action.

### 5. Stale-revision rejection

From Client A, deliberately send a closeout using old Revision B. Expected result:

```text
isError: true
error.code: CONTEXT_CLOSEOUT_STALE
```

Do not retry using the stale revision. Bootstrap again, review Revision C, then decide whether a new closeout is actually needed.

## Acceptance criteria

- Both devices discover all five MCP tools.
- Both read the same private Workspace and agree on Revision B then Revision C.
- GitHub contains the two expected test commits.
- The stale Revision B write is rejected.
- Only the test route's allowlisted files changed.
- The profile, rules, unrelated projects, `.env`, tokens, and private keys were unchanged.
- The two clients did not reuse a device token.

## If it fails

Stop before retrying writes. Capture the error code, masked endpoint, client/device ID, revision, and the exact failed step in the private report. Use [Troubleshooting](TROUBLESHOOTING.md) and the bilingual [cross-agent sync prompt](../prompts/11-cross-agent-sync-test.md) before changing configuration.
