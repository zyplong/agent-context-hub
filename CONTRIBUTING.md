# Contributing

[English](CONTRIBUTING.md) | [简体中文](CONTRIBUTING.zh-CN.md)

## Development

```bash
npm install
npm test
npm run typecheck
npm run build
```

Keep contributions focused and add or update tests for observable behavior changes.

## Security and privacy rules

- Never commit `.env`, credentials, private keys, real workspace files, network hostnames, or user data.
- Use generic values in fixtures and documentation.
- Do not change the write allowlist or authorization behavior without tests.
- Report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).

## Pull requests

Explain the user-visible behavior, tests run, and any security implications. Keep the private user workspace separate from this public server repository.
