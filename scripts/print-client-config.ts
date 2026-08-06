import fs from "node:fs";
import path from "node:path";

import { readEnvValue } from "../src/setup/env-file.js";
import {
  isSupportedClient,
  renderClientConfig,
  supportedClients,
} from "../src/setup/client-config.js";

const argumentsList = process.argv.slice(2);
if (argumentsList.includes("--help")) {
  printHelp();
  process.exit(0);
}

const requestedClient = requiredOption(argumentsList, "--client");
if (!isSupportedClient(requestedClient)) {
  throw new Error(`Unsupported client: ${requestedClient}. Choose one of: ${supportedClients.join(", ")}`);
}
const envFile = path.resolve(optionValue(argumentsList, "--env-file") ?? ".env");
if (!fs.existsSync(envFile)) {
  throw new Error(`Environment file does not exist: ${envFile}`);
}
const envText = fs.readFileSync(envFile, "utf8");
const endpoint = optionValue(argumentsList, "--url") ?? derivedLocalEndpoint(envText);
const tokenEnvName = optionValue(argumentsList, "--token-env") ?? "PERSONAL_CONTEXT_DEVICE_TOKEN";

console.log(renderClientConfig({ client: requestedClient, endpoint, tokenEnvName }));

function derivedLocalEndpoint(envText: string): string {
  const host = readEnvValue(envText, "PERSONAL_CONTEXT_HTTP_HOST") ?? "127.0.0.1";
  const port = readEnvValue(envText, "PERSONAL_CONTEXT_HTTP_PORT") ?? "3000";
  return `http://${host}:${port}/mcp`;
}

function requiredOption(argumentsList: string[], option: string): string {
  return optionValue(argumentsList, option) ?? fail(`${option} is required`);
}

function optionValue(argumentsList: string[], option: string): string | undefined {
  const index = argumentsList.indexOf(option);
  if (index === -1) {
    return undefined;
  }
  const value = argumentsList[index + 1];
  if (!value || value.startsWith("--")) {
    throw new Error(`${option} requires a value`);
  }
  return value;
}

function fail(message: string): never {
  throw new Error(message);
}

function printHelp(): void {
  console.log(`Usage: npm run setup:print-client -- --client codex|openclaw|hermes|claude-code [--url MCP_URL] [--token-env ENV_NAME]

Prints a generic, non-secret connection profile. It does not write any client configuration file.`);
}
