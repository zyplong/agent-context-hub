# Start Here

Use this vault as durable, reviewable context. Do not ask an Agent to read the entire repository by default.

For every task:

1. Select a route from `context-map.yaml`.
2. Read only the route's required files.
3. Distinguish confirmed facts, pending candidates, and unknown information.
4. At task end, record only factual status, evidence, and next actions.

If you use Agent Context Hub, agents should call `context_routes` and `context_bootstrap` before work. They should call `context_closeout` only after a real task and only with evidence.
