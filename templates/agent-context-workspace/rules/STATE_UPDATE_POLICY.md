# State Update Policy

`CURRENT_STATE.yaml` contains confirmed current facts. `NEXT_ACTIONS.md` contains actionable next steps.

Uncertain, inferred, or user-unconfirmed information belongs in `CANDIDATE_UPDATES.yaml` with `pending_confirmation` status. A candidate must not become a formal fact until a human accepts it.

Allowed candidate statuses:

- `pending_confirmation`
- `accepted`
- `rejected`
- `superseded`

Keep rejected and superseded candidates for auditability. Do not place credentials, raw chat logs, or private documents in candidate updates.

Each candidate must have a stable `id`, a SHA-256 `content_hash`, observation metadata, and nullable review metadata. `context_closeout` only adds deduplicated `pending_confirmation` candidates. A write-authorized reviewer may use `context_review_candidate` to set `accepted`, `rejected`, or `superseded`; accepting a candidate does not automatically alter `CURRENT_STATE.yaml`.
