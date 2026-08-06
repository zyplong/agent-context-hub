# Security

[English](SECURITY.md) | [简体中文](SECURITY.zh-CN.md)

## Keep private data out of this repository

Never commit a real `.env`, device token, GitHub App private key, GitHub installation ID, personal workspace export, network hostname, or personal profile.

Create a separate private `personal-context-workspace` repository for your data. Give the GitHub App access to that one repository only.

## Tokens

- Generate a random token for every device or agent.
- Grant `context:read` by default; grant write access only to trusted devices.
- Store tokens in an OS keychain, a deployment secret manager, or an untracked file with owner-only permissions.
- Revoke a device by removing its token grant and restarting the server.

## Write boundary

`context_closeout` can write only paths explicitly listed under a route's `write` key. It never writes profile, rules, credentials, or arbitrary workspace files.

## Vulnerability reports

Do not open a public issue containing secrets or exploit details. Contact the repository maintainer privately and include only the minimum information needed to reproduce the issue.
