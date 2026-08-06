# 07 — Create Device Token

## Suitable for

Use for one named client after network setup.

## Preconditions

User has approved creating a token and write scope if requested.

## Goal

Add a unique masked device grant without overwriting existing grants.

## Allowed operations

Inspect current grant IDs, generate a strong token, create a backup, and update only the intended device.

## Forbidden operations

Reuse a token, print it more than once, grant write without confirmation, or commit .env.

## Copyable prompt

```text
Create a unique token for device <DEVICE_ID>. First inspect existing device IDs without printing tokens. Default to context:read. Ask explicit confirmation before adding context:write. Back up config, generate a random token, display it once only, then mask it in every later output. Test missing-token 401, read access, and write denial or permission as appropriate.
```

## Success output

Device ID, masked token fingerprint, scopes, backup location, and test outcomes.

## Failure output

Reason no change was made and an exact permission or config blocker.

## Acceptance criteria

One unique token exists, tests match intended scopes, and no secret is committed.

## Security notes

Hub Device Tokens are not Tailscale Auth Keys.

## Next entry

[08-generate-client-config](./08-generate-client-config.md)

