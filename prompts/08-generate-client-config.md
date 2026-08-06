# 08 — Generate Client Config

## Suitable for

Use after URL and device token exist.

## Preconditions

A real client type and configuration location have been detected.

## Goal

Produce a copyable, client-appropriate MCP configuration.

## Allowed operations

Inspect the client's installed version and official configuration location; use only the actual URL and masked display outside the snippet.

## Forbidden operations

Guess client syntax or print the token outside the necessary local configuration action.

## Copyable prompt

```text
Generate MCP configuration for client <CLIENT>. Detect its actual configuration format and location first. Use Streamable HTTP, the actual MCP URL, and Authorization Bearer device token. State whether restart or a new session is required. Do not invent paths or syntax.
```

## Success output

Config location, sanitized snippet shape, restart requirement, and probe command.

## Failure output

Unsupported client capability or missing local configuration location.

## Acceptance criteria

Configuration is based on detected client behavior, not theory.

## Security notes

Do not paste the token into chat transcripts or commits.

## Next entry

[09-register-mcp](./09-register-mcp.md)

