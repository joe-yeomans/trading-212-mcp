#!/usr/bin/env node
import { parseArgs } from "node:util";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { Trading212Client, type Environment } from "./client.js";
import { createServer } from "./server.js";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

const { values: args } = parseArgs({
  options: {
    config: { type: "string" },
    "api-key": { type: "string" },
    "api-secret": { type: "string" },
    env: { type: "string" },
  },
  strict: true,
});

// Credentials can come from a .env-style config file (for clients with no env-var field), real env vars, or flags.
if (args.config) {
  try {
    process.loadEnvFile(args.config);
  } catch (err) {
    fail(`Could not read config file "${args.config}": ${err instanceof Error ? err.message : err}`);
  }
}

const apiKey = args["api-key"] ?? process.env.T212_API_KEY;
const apiSecret = args["api-secret"] ?? process.env.T212_API_SECRET;
const environment = (args.env ?? process.env.T212_ENV ?? "live").toLowerCase() as Environment;

if (!apiKey || !apiSecret) {
  fail("Missing Trading 212 credentials. Set T212_API_KEY and T212_API_SECRET, or pass --config <path>.");
}
if (environment !== "demo" && environment !== "live") {
  fail(`Invalid environment "${environment}" (expected "demo" or "live").`);
}

const client = new Trading212Client({ apiKey, apiSecret, environment });
await createServer(client).connect(new StdioServerTransport());
console.error(`Trading 212 MCP server running (${environment}, read-only).`);
