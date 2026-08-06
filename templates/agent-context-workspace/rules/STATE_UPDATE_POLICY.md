# State Update Policy

`CURRENT_STATE.yaml` contains confirmed current facts. `NEXT_ACTIONS.md` contains actionable next steps.

Uncertain, inferred, or user-unconfirmed information belongs in `CANDIDATE_UPDATES.yaml` with `pending_confirmation` status. A candidate must not become a formal fact until a human accepts it.

Allowed candidate statuses:

- `pending_confirmation`
- `accepted`
- `rejected`
- `superseded`

Keep rejected and superseded candidates for auditability. Do not place credentials, raw chat logs, or private documents in candidate updates.
