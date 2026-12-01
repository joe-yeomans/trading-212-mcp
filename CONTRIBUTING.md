# Contributing

Thanks for your interest in improving trading-212-mcp!

## Scope

This project is a small, **read-only** MCP server for the
[Trading 212 Public API](https://docs.trading212.com/api). Contributions that add useful read
endpoints, improve tool descriptions, error handling or docs are very welcome. Features that place,
modify or cancel orders are intentionally out of scope.

## Development

```bash
git clone https://github.com/joe-yeomans/trading-212-mcp.git
cd trading-212-mcp
npm install          # installs and builds dist/
npm run dev          # recompile on change
npm run typecheck
```

To try your build in an MCP client, point it at `node /absolute/path/to/dist/index.js` with
`T212_API_KEY` / `T212_API_SECRET` set. Prefer a **demo** account key (`T212_ENV=demo`) while developing.

Project layout:

- `src/client.ts`: thin HTTP client for the Trading 212 API
- `src/server.ts`: MCP tool definitions
- `src/index.ts`: config loading and stdio startup

## Pull requests

1. Fork the repo and create a branch from `main`.
2. Keep changes focused, and match the existing code style.
3. Make sure `npm run typecheck` and `npm run build` pass (CI runs them too).
4. Never include API keys, account IDs or real financial data in code, tests, issues or screenshots.

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE), and
to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
