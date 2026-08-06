# 06 — Configure Tailscale

## Suitable for

Use after local Hub health is confirmed.

## Preconditions

Tailscale installation/login may require user approval.

## Goal

Expose the local MCP only inside the tailnet and report the actual HTTPS URL.

## Allowed operations

Inspect install, login, device, tailnet, IP, MagicDNS, Serve status, and local health before enabling Serve.

## Forbidden operations

Use Funnel, expose public internet, store an Auth Key in Hub config, or guess URL.

## Copyable prompt

```text
Check Tailscale and local MCP health first. Do not change anything until you report installation, login state, device, tailnet, IP, MagicDNS, and Serve status. If approved, configure tailnet-only Serve, derive the URL from command output, and verify health through it. Do not use Funnel.
```

## Success output

Observed tailnet-only MCP URL, health result, and stop command.

## Failure output

Observed networking error and one safe next action.

## Acceptance criteria

Remote health works without public exposure.

## Security notes

Tailscale Auth Keys are not Hub Device Tokens; do not reveal either.

## Next entry

[07-create-device-token](./07-create-device-token.md)

