#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs, parseEnv } from "node:util";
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

// Precedence: flags > --config file > environment variables.
// The config file beats env vars so one shared environment can serve several accounts,
// each selected by pointing --config at a different file.
let fileConfig: Record<string, string | undefined> = {};
if (args.config) {
  try {
    fileConfig = parseEnv(readFileSync(args.config, "utf8"));
  } catch (err) {
    fail(`Could not read config file "${args.config}": ${err instanceof Error ? err.message : err}`);
  }
}

const setting = (name: string) => fileConfig[name] || process.env[name];

const apiKey = args["api-key"] ?? setting("T212_API_KEY");
const apiSecret = args["api-secret"] ?? setting("T212_API_SECRET");
const environment = (args.env ?? setting("T212_ENV") ?? "live").toLowerCase() as Environment;

if (!apiKey || !apiSecret) {
  fail("Missing Trading 212 credentials. Set T212_API_KEY and T212_API_SECRET, or pass --config <path>.");
}
if (environment !== "demo" && environment !== "live") {
  fail(`Invalid environment "${environment}" (expected "demo" or "live").`);
}

const client = new Trading212Client({ apiKey, apiSecret, environment });
await createServer(client).connect(new StdioServerTransport());
console.error(`Trading 212 MCP server running (${environment}, read-only).`);
