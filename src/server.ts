import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { Instrument, Page, Trading212Client } from "./client.js";

// Instruments are cached: the list is large, refreshed every 10 min upstream, and limited to 1 req / 50s.
let instrumentCache: { at: number; data: Instrument[] } | undefined;

/** Build an MCP server exposing read-only Trading 212 tools. */
export function createServer(client: Trading212Client): McpServer {
  const server = new McpServer({ name: "trading-212", version: "0.1.0" });

  const readOnly = { readOnlyHint: true, openWorldHint: true } as const;

  /** Wrap a handler so results become JSON text and errors become tool errors. */
  function handle<A>(fn: (args: A) => Promise<unknown>) {
    return async (args: A) => {
      try {
        const data = await fn(args);
        return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
      } catch (err) {
        return {
          isError: true,
          content: [{ type: "text" as const, text: err instanceof Error ? err.message : String(err) }],
        };
      }
    };
  }

  /** Turn the API's `nextPagePath` into a plain cursor the agent can pass back. */
  function withCursor(page: Page) {
    let nextCursor: string | null = null;
    if (page.nextPagePath) {
      nextCursor = new URL(page.nextPagePath, "https://x").searchParams.get("cursor");
    }
    return { items: page.items, nextCursor };
  }

  const pagination = {
    cursor: z.string().optional().describe("Cursor from a previous call's nextCursor, to fetch the next page."),
    limit: z.number().int().min(1).max(50).optional().describe("Items per page (max 50, default 20)."),
  };

  async function getInstrumentsCached() {
    if (!instrumentCache || Date.now() - instrumentCache.at > 10 * 60_000) {
      instrumentCache = { at: Date.now(), data: await client.getInstruments() };
    }
    return instrumentCache.data;
  }

  server.registerTool(
    "get_account_summary",
    {
      title: "Account summary",
      description: "Cash, invested capital, unrealised P&L and total value of the Trading 212 account.",
      annotations: readOnly,
    },
    handle(() => client.getAccountSummary()),
  );

  server.registerTool(
    "get_positions",
    {
      title: "Open positions",
      description: "All open positions with quantity, average price, current price and P&L. Optionally filter by ticker.",
      inputSchema: {
        ticker: z.string().optional().describe("Trading 212 ticker, e.g. AAPL_US_EQ."),
      },
      annotations: readOnly,
    },
    handle(({ ticker }) => client.getPositions(ticker)),
  );

  server.registerTool(
    "search_instruments",
    {
      title: "Search instruments",
      description:
        "Search tradable instruments by ticker, name or ISIN. Use this to find the Trading 212 ticker (e.g. AAPL_US_EQ) for a company.",
      inputSchema: {
        query: z.string().min(1).describe("Text to match against ticker, name, short name or ISIN (case-insensitive)."),
        limit: z.number().int().min(1).max(100).optional().describe("Maximum results (default 20)."),
      },
      annotations: readOnly,
    },
    handle(async ({ query, limit = 20 }) => {
      const q = query.toLowerCase();
      const matches = (await getInstrumentsCached()).filter((i) =>
        [i.ticker, i.name, i.shortName, i.isin].some((v) => v?.toLowerCase().includes(q)),
      );
      return { total: matches.length, results: matches.slice(0, limit) };
    }),
  );

  server.registerTool(
    "get_exchanges",
    {
      title: "Exchanges",
      description: "Exchanges available on Trading 212 and their working schedules (opening hours).",
      annotations: readOnly,
    },
    handle(() => client.getExchanges()),
  );

  server.registerTool(
    "get_pending_orders",
    {
      title: "Pending orders",
      description: "Orders that are currently active (not yet filled, cancelled or expired).",
      annotations: readOnly,
    },
    handle(() => client.getPendingOrders()),
  );

  server.registerTool(
    "get_pending_order",
    {
      title: "Pending order",
      description: "A single pending order by its ID.",
      inputSchema: { id: z.number().int().describe("Order ID.") },
      annotations: readOnly,
    },
    handle(({ id }) => client.getPendingOrder(id)),
  );

  server.registerTool(
    "get_order_history",
    {
      title: "Order history",
      description: "Historical (filled, cancelled, rejected) orders, newest first. Paginated via nextCursor.",
      inputSchema: {
        ticker: z.string().optional().describe("Filter by ticker, e.g. AAPL_US_EQ."),
        ...pagination,
      },
      annotations: readOnly,
    },
    handle(async (args) => withCursor(await client.getOrderHistory(args))),
  );

  server.registerTool(
    "get_dividend_history",
    {
      title: "Dividend history",
      description: "Dividends paid out to the account, newest first. Paginated via nextCursor.",
      inputSchema: {
        ticker: z.string().optional().describe("Filter by ticker, e.g. AAPL_US_EQ."),
        ...pagination,
      },
      annotations: readOnly,
    },
    handle(async (args) => withCursor(await client.getDividendHistory(args))),
  );

  server.registerTool(
    "get_transaction_history",
    {
      title: "Transaction history",
      description: "Deposits, withdrawals and other cash movements, newest first. Paginated via nextCursor.",
      inputSchema: {
        time: z.string().optional().describe("Only return transactions from this ISO 8601 date-time onwards."),
        ...pagination,
      },
      annotations: readOnly,
    },
    handle(async (args) => withCursor(await client.getTransactionHistory(args))),
  );

  return server;
}
