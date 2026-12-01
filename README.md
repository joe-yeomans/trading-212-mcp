# trading-212-mcp

[![CI](https://github.com/joe-yeomans/trading-212-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/joe-yeomans/trading-212-mcp/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

A small, **read-only** [Model Context Protocol](https://modelcontextprotocol.io) server for the
[Trading 212 Public API](https://docs.trading212.com/api). It lets an AI agent (Claude, Cursor, etc.)
look at your Trading 212 account: balances, positions, orders, dividends and transactions.

It cannot place, change or cancel orders.

> Unofficial project, not affiliated with Trading 212. The Trading 212 API is in beta and only
> supports **Invest** and **Stocks ISA** accounts.

## Tools

| Tool | Description |
| --- | --- |
| `get_account_summary` | Cash, invested capital, P&L and total account value |
| `get_positions` | Open positions (optional `ticker` filter) |
| `search_instruments` | Find instruments by ticker, name or ISIN (cached for 10 min) |
| `get_exchanges` | Exchanges and their opening hours |
| `get_pending_orders` | Active orders that are not yet filled |
| `get_pending_order` | A single pending order by ID |
| `get_order_history` | Past orders, paginated (`ticker`, `limit`, `cursor`) |
| `get_dividend_history` | Dividends received, paginated (`ticker`, `limit`, `cursor`) |
| `get_transaction_history` | Deposits and withdrawals, paginated (`time`, `limit`, `cursor`) |

Paginated tools return `{ items, nextCursor }`. To get the next page, pass `nextCursor` back as `cursor`.

## Setup

### 1. Get API credentials

In the Trading 212 app, go to **Settings → API (Beta)** and generate an API key. You get a
**key** and a **secret**. This server only reads data, so give the key read permissions only.

Keys are tied to either your **demo** (practice) or **live** account. Set `T212_ENV=demo` if you are using a practice-account key.

### 2. Add to your MCP client

The server runs over stdio and can be launched with `npx` straight from GitHub. npx builds it on
first install, so you don't need to clone anything.

**Grok** (Connectors → Add a custom connector)

| Field | Value |
| --- | --- |
| Type | Command |
| Command | `npx` |
| Arguments | `-y` |
| | `github:joe-yeomans/trading-212-mcp` |
| Environment | `T212_API_KEY`, `T212_API_SECRET` |

**Claude Code**

```bash
claude mcp add trading-212 \
  -e T212_API_KEY=your-key \
  -e T212_API_SECRET=your-secret \
  -e T212_ENV=live \
  -- npx -y github:joe-yeomans/trading-212-mcp
```

**Claude Desktop / Cursor / other clients** (`mcpServers` JSON config)

```json
{
  "mcpServers": {
    "trading-212": {
      "command": "npx",
      "args": ["-y", "github:joe-yeomans/trading-212-mcp"],
      "env": {
        "T212_API_KEY": "your-key",
        "T212_API_SECRET": "your-secret",
        "T212_ENV": "live"
      }
    }
  }
}
```

If your client has no environment variable field, keep the credentials in a `.env`-style file
(see `.env.example`) and add the arguments `--config /absolute/path/to/.env`.

## Configuration

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `T212_API_KEY` | yes | | API key |
| `T212_API_SECRET` | yes | | API secret |
| `T212_ENV` | no | `live` | `live` or `demo` |

Priority, highest first: flags (`--api-key`, `--api-secret`, `--env`), then the `--config`
file, then environment variables.

### Multiple accounts

Because a `--config` file overrides environment variables, you can run one connector per
account (for example Invest and Stocks ISA), each with its own config file:

```bash
# ~/.config/trading-212-mcp/invest.env
T212_API_KEY=...
T212_API_SECRET=...

# ~/.config/trading-212-mcp/isa.env
T212_API_KEY=...
T212_API_SECRET=...
```

```json
{
  "mcpServers": {
    "t212-invest": {
      "command": "npx",
      "args": ["-y", "github:joe-yeomans/trading-212-mcp", "--config", "/Users/you/.config/trading-212-mcp/invest.env"]
    },
    "t212-isa": {
      "command": "npx",
      "args": ["-y", "github:joe-yeomans/trading-212-mcp", "--config", "/Users/you/.config/trading-212-mcp/isa.env"]
    }
  }
}
```

## Rate limits

Trading 212 sets rate limits per account, for example 1 request every 5s for the account summary
and 1 request every 50s for the instrument list. If you hit a limit, the tool returns an error
that says when the limit resets.

## Development

```bash
git clone https://github.com/joe-yeomans/trading-212-mcp.git
cd trading-212-mcp
npm install        # also builds dist/
npm run dev        # tsc --watch
```

To run your local build, point your client at `node /absolute/path/to/trading-212-mcp/dist/index.js`.

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md). To report a security issue, see
[SECURITY.md](SECURITY.md).

## Disclaimer

This is an unofficial, community project. It isn't affiliated with, endorsed by or supported by
Trading 212. "Trading 212" is a trademark of its respective owner. The software is provided "as is"
without warranty (see [LICENSE](LICENSE)). Nothing it outputs is financial advice. You are responsible
for keeping your API credentials secure.

## License

[MIT](LICENSE)
