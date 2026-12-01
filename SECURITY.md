# Security Policy

This server handles Trading 212 API credentials and account data, so security reports are taken seriously.

## Reporting a vulnerability

Please **do not open a public issue**. Report it privately via
[GitHub Security Advisories](https://github.com/joe-yeomans/trading-212-mcp/security/advisories/new).

You can expect an acknowledgement within a few days. Once a fix is released the advisory will be published,
with credit if you'd like it.

## Supported versions

Only the latest version on the `main` branch is supported.

## Good practice for users

- Store your API key and secret in your MCP client's secret/env settings or a `--config` file with
  `chmod 600` permissions. Never commit them.
- Give your API key the minimum permissions it needs. This server only reads data.
- If a key may have leaked, revoke it immediately in the Trading 212 app (Settings → API).
