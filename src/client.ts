export type Environment = "demo" | "live";

export class Trading212Error extends Error {
  constructor(
    public readonly status: number,
    public readonly body: string,
    public readonly path: string,
  ) {
    super(`Trading 212 API ${status} on ${path}: ${body || "(no body)"}`);
  }
}

export interface Trading212ClientOptions {
  apiKey: string;
  apiSecret: string;
  environment?: Environment;
}

type Query = Record<string, string | number | undefined>;

/** Minimal read-only client for the Trading 212 Public API (v0). */
export class Trading212Client {
  private readonly baseUrl: string;
  private readonly authHeader: string;

  constructor({ apiKey, apiSecret, environment = "demo" }: Trading212ClientOptions) {
    this.baseUrl = `https://${environment}.trading212.com`;
    this.authHeader = `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}`;
  }

  async get<T = unknown>(path: string, query: Query = {}): Promise<T> {
    const url = new URL(path, this.baseUrl);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }

    const res = await fetch(url, {
      headers: { Authorization: this.authHeader, Accept: "application/json" },
    });

    if (!res.ok) {
      let body = await res.text().catch(() => "");
      if (res.status === 429) {
        const reset = res.headers.get("x-ratelimit-reset");
        body = `Rate limited.${reset ? ` Limit resets at ${new Date(Number(reset) * 1000).toISOString()}.` : ""} ${body}`;
      }
      throw new Trading212Error(res.status, body.trim(), url.pathname);
    }

    const text = await res.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  // Account
  getAccountSummary() {
    return this.get("/api/v0/equity/account/summary");
  }

  // Positions
  getPositions(ticker?: string) {
    return this.get<unknown[]>("/api/v0/equity/positions", { ticker });
  }

  // Instruments
  getInstruments() {
    return this.get<Instrument[]>("/api/v0/equity/metadata/instruments");
  }

  getExchanges() {
    return this.get<unknown[]>("/api/v0/equity/metadata/exchanges");
  }

  // Pending orders
  getPendingOrders() {
    return this.get<unknown[]>("/api/v0/equity/orders");
  }

  getPendingOrder(id: number) {
    return this.get(`/api/v0/equity/orders/${id}`);
  }

  // History (cursor paginated)
  getOrderHistory(q: { cursor?: string; ticker?: string; limit?: number }) {
    return this.get<Page>("/api/v0/equity/history/orders", q);
  }

  getDividendHistory(q: { cursor?: string; ticker?: string; limit?: number }) {
    return this.get<Page>("/api/v0/equity/history/dividends", q);
  }

  getTransactionHistory(q: { cursor?: string; time?: string; limit?: number }) {
    return this.get<Page>("/api/v0/equity/history/transactions", q);
  }
}

export interface Instrument {
  ticker: string;
  name?: string;
  shortName?: string;
  isin?: string;
  currencyCode?: string;
  type?: string;
  [key: string]: unknown;
}

export interface Page {
  items: unknown[];
  nextPagePath: string | null;
}
