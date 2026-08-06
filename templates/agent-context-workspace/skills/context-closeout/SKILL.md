# Context Closeout

Use this procedure when a task is completed, paused, blocked, or handed to another device.

1. Read the current route and save the `workspaceRevision` returned by `context_bootstrap`.
2. Summarize only verified work; include named test output or an actual observation for tested statuses.
3. Write confirmed project state only through `context_closeout`.
4. Send uncertain information to `CANDIDATE_UPDATES.yaml`; do not promote it to profile or confirmed state.
5. If the revision is stale, bootstrap again and reconcile instead of overwriting another agent's work.
