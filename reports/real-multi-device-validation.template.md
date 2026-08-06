# Private real multi-device validation report

> Keep this completed report private. Use placeholders or masked values only if a public issue is necessary.

## Scope

- Date/time and timezone:
- Service-host device ID:
- Client A / device ID:
- Client B / device ID:
- MCP URL (masked):
- Private test route: `context-sync-test`

## Preconditions

- [ ] `npm run setup:check` passed on the service host.
- [ ] Both devices joined the same Tailnet.
- [ ] Tailscale Funnel is disabled.
- [ ] Client A and Client B used different device tokens.
- [ ] Only the test route is writable by this exercise.

## Results

| Step | Client | Expected result | Actual result | Evidence |
| --- | --- | --- | --- | --- |
| Tool discovery | A | Five MCP tools |  |  |
| Bootstrap | A | Revision A |  |  |
| Closeout | A | Revision B + commit |  |  |
| Bootstrap | B | Sees Revision B |  |  |
| Closeout | B | Revision C + commit |  |  |
| Bootstrap | A | Sees Revision C |  |  |
| Stale closeout | A | `CONTEXT_CLOSEOUT_STALE` |  |  |

## Commit and path audit

- Commit from Client A:
- Commit from Client B:
- `changedPaths` from Client A:
- `changedPaths` from Client B:
- Confirmed no unrelated files changed: yes / no

## Failures and fixes

- Failure:
- Error code:
- Fix attempted:
- Result:

## Final decision

- [ ] Passed all acceptance criteria.
- [ ] Blocked; further changes needed.
- [ ] Failed; incident captured privately.
