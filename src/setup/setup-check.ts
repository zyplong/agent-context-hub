import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

import { readDeviceGrants, readEnvValue } from "./env-file.js";

export type CheckStatus = "pass" | "warning" | "fail" | "not_checked";

export interface SetupCheckItem {
  name: string;
  status: CheckStatus;
  detail: string;
}

export interface SetupCheckOptions {
  projectDirectory: string;
  envFile?: string;
  fetcher?: typeof fetch;
  environment?: NodeJS.ProcessEnv;
  commandRunner?: CommandRunner;
}

export interface SetupCheckReport {
  projectDirectory: string;
  envFile: string;
  items: SetupCheckItem[];
  remoteMcpUrl?: string;
}

export interface CommandResult {
  status: number | null;
  stdout: string;
  error?: Error;
}

export type CommandRunner = (command: string, args: string[]) => CommandResult;

export async function collectSetupCheck(
  options: SetupCheckOptions,
): Promise<SetupCheckReport> {
  const envFile = options.envFile ?? path.join(options.projectDirectory, ".env");
  const commandRunner = options.commandRunner ?? runCommand;
  const items: SetupCheckItem[] = [
    checkDirectory(options.projectDirectory),
    checkFile(path.join(options.projectDirectory, "package.json"), "package.json"),
    checkExecutable("git", "Git", commandRunner),
    checkExecutable("npm", "npm", commandRunner),
  ];
  const tailscale = checkTailscale(commandRunner);
  items.push(...tailscale.items);

  if (!fs.existsSync(envFile)) {
    items.push({
      name: ".env",
      status: "fail",
      detail: `Not found at ${envFile}`,
    });
    items.push({
      name: "HTTP health",
      status: "not_checked",
      detail: "Skipped because .env is missing",
    });
    return { projectDirectory: options.projectDirectory, envFile, items, remoteMcpUrl: tailscale.remoteMcpUrl };
  }

  items.push(checkSecretFilePermissions(envFile, ".env"));
  const envText = fs.readFileSync(envFile, "utf8");
  items.push(...checkHubConfiguration(envText));
  items.push(checkWorkspace(options.environment ?? process.env));
  items.push(await checkHttpHealth(envText, options.fetcher ?? fetch));
  items.push(await checkMcpEndpoint(envText, options.fetcher ?? fetch));
  return { projectDirectory: options.projectDirectory, envFile, items, remoteMcpUrl: tailscale.remoteMcpUrl };
}

export function formatSetupCheck(report: SetupCheckReport): string {
  const lines = [
    "Agent Context Hub setup check",
    `Project: ${report.projectDirectory}`,
    `Environment file: ${report.envFile}`,
    "",
  ];
  for (const item of report.items) {
    lines.push(`${statusLabel(item.status)} ${item.name}: ${item.detail}`);
  }
  lines.push("", "No secrets, tokens, or private-key contents were printed.");
  return lines.join("\n");
}

function checkDirectory(directory: string): SetupCheckItem {
  return fs.existsSync(directory) && fs.statSync(directory).isDirectory()
    ? { name: "Project directory", status: "pass", detail: "Found" }
    : { name: "Project directory", status: "fail", detail: `Not found: ${directory}` };
}

function checkFile(filePath: string, name: string): SetupCheckItem {
  return fs.existsSync(filePath)
    ? { name, status: "pass", detail: "Found" }
    : { name, status: "fail", detail: `Not found: ${filePath}` };
}

function runCommand(command: string, args: string[]): CommandResult {
  const result = spawnSync(command, args, {
    encoding: "utf8",
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    error: result.error,
  };
}

function checkExecutable(command: string, name: string, runner: CommandRunner): SetupCheckItem {
  const result = runner(command, ["--version"]);
  return result.error
    ? { name, status: "warning", detail: "Not found on PATH" }
    : { name, status: "pass", detail: "Available on PATH" };
}

function checkTailscale(runner: CommandRunner): {
  items: SetupCheckItem[];
  remoteMcpUrl?: string;
} {
  const status = runner("tailscale", ["status", "--json"]);
  if (status.error || status.status !== 0) {
    return {
      items: [
        { name: "Tailscale", status: "warning", detail: "Not installed, not running, or not logged in" },
        { name: "Tailscale Serve", status: "warning", detail: "Skipped until Tailscale is connected" },
      ],
    };
  }

  const state = parseJsonObject(status.stdout);
  const backendState = typeof state?.BackendState === "string" ? state.BackendState : "unknown";
  const dnsName = readNestedString(state, ["Self", "DNSName"]);
  const connected = backendState === "Running";
  const serve = runner("tailscale", ["serve", "status", "--json"]);
  const urls = serve.error || serve.status !== 0 ? [] : findHttpsUrls(serve.stdout);
  const remoteMcpUrl = urls[0] ? `${urls[0]!.replace(/\/$/, "")}/mcp` : undefined;

  return {
    items: [
      connected
        ? { name: "Tailscale", status: "pass", detail: dnsName ? `Connected as ${dnsName}` : "Connected" }
        : { name: "Tailscale", status: "warning", detail: `Backend state: ${backendState}` },
      remoteMcpUrl
        ? { name: "Tailscale Serve", status: "pass", detail: `Discovered MCP URL: ${remoteMcpUrl}` }
        : { name: "Tailscale Serve", status: "warning", detail: "No HTTPS Serve URL discovered" },
    ],
    remoteMcpUrl,
  };
}

function checkHubConfiguration(envText: string): SetupCheckItem[] {
  const required = [
    "PERSONAL_CONTEXT_GITHUB_OWNER",
    "PERSONAL_CONTEXT_GITHUB_REPO",
    "PERSONAL_CONTEXT_GITHUB_APP_ID",
    "PERSONAL_CONTEXT_GITHUB_INSTALLATION_ID",
  ];
  const missing = required.filter((key) => !readEnvValue(envText, key));
  const inlinePrivateKey = readEnvValue(envText, "PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY");
  const privateKeyFile = readEnvValue(
    envText,
    "PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY_FILE",
  );
  const privateKeyCheck = checkPrivateKey(inlinePrivateKey, privateKeyFile);
  const grants = safelyReadDeviceGrants(envText);

  return [
    missing.length === 0 && privateKeyCheck.status === "pass"
      ? { name: "GitHub App configuration", status: "pass", detail: "Required values are present" }
      : {
          name: "GitHub App configuration",
          status: "fail",
          detail: `Missing or invalid: ${[...missing, ...(privateKeyCheck.status === "pass" ? [] : ["private key or private-key file"])].join(", ")}`,
        },
    privateKeyCheck,
    grants.ok
      ? {
          name: "Device grants",
          status: grants.value.length > 0 ? "pass" : "fail",
          detail: grants.value.length > 0 ? `${grants.value.length} configured (tokens hidden)` : "No device grants configured",
        }
      : { name: "Device grants", status: "fail", detail: grants.error },
  ];
}

function checkSecretFilePermissions(filePath: string, name: string): SetupCheckItem {
  if (process.platform === "win32") {
    return {
      name,
      status: "warning",
      detail: "Found; verify access is restricted to your Windows account (contents not printed)",
    };
  }
  const mode = fs.statSync(filePath).mode & 0o777;
  return mode & 0o077
    ? {
        name,
        status: "fail",
        detail: `Permissions are ${mode.toString(8)}; run chmod 600 ${filePath}`,
      }
    : { name, status: "pass", detail: "Found with owner-only permissions (contents not printed)" };
}

function checkPrivateKey(
  inlinePrivateKey: string | undefined,
  privateKeyFile: string | undefined,
): SetupCheckItem {
  if (inlinePrivateKey) {
    return { name: "GitHub App private key", status: "pass", detail: "Inline value is present (not printed)" };
  }
  if (!privateKeyFile) {
    return { name: "GitHub App private key", status: "fail", detail: "No inline key or private-key file is configured" };
  }
  if (!fs.existsSync(privateKeyFile)) {
    return { name: "GitHub App private key", status: "fail", detail: "Configured private-key file does not exist" };
  }
  try {
    fs.accessSync(privateKeyFile, fs.constants.R_OK);
  } catch {
    return { name: "GitHub App private key", status: "fail", detail: "Configured private-key file is not readable" };
  }
  const permissions = checkSecretFilePermissions(privateKeyFile, "GitHub App private key");
  return permissions.status === "pass"
    ? { name: "GitHub App private key", status: "pass", detail: "Private-key file is readable with restricted permissions" }
    : permissions;
}

function checkWorkspace(environment: NodeJS.ProcessEnv): SetupCheckItem {
  const workspace = environment.PERSONAL_CONTEXT_WORKSPACE;
  if (!workspace) {
    return {
      name: "Private Context Vault",
      status: "warning",
      detail: "PERSONAL_CONTEXT_WORKSPACE is not set; not needed for HTTP-only deployments",
    };
  }
  const contextMap = path.join(workspace, "context-map.yaml");
  return fs.existsSync(contextMap)
    ? { name: "Private Context Vault", status: "pass", detail: "Found context-map.yaml" }
    : { name: "Private Context Vault", status: "fail", detail: "context-map.yaml was not found at the configured workspace path" };
}

async function checkHttpHealth(
  envText: string,
  fetcher: typeof fetch,
): Promise<SetupCheckItem> {
  const host = readEnvValue(envText, "PERSONAL_CONTEXT_HTTP_HOST") || "127.0.0.1";
  const port = readEnvValue(envText, "PERSONAL_CONTEXT_HTTP_PORT") || "3000";
  const healthUrl = `${localHttpBaseUrl(host, port)}/healthz`;
  try {
    const response = await fetcher(healthUrl, {
      signal: AbortSignal.timeout(3_000),
    });
    return response.ok
      ? { name: "HTTP health", status: "pass", detail: `${healthUrl} returned ${response.status}` }
      : { name: "HTTP health", status: "warning", detail: `${healthUrl} returned ${response.status}` };
  } catch {
    return {
      name: "HTTP health",
      status: "warning",
      detail: `${healthUrl} is not reachable; start the service before remote tests`,
    };
  }
}

async function checkMcpEndpoint(
  envText: string,
  fetcher: typeof fetch,
): Promise<SetupCheckItem> {
  const host = readEnvValue(envText, "PERSONAL_CONTEXT_HTTP_HOST") || "127.0.0.1";
  const port = readEnvValue(envText, "PERSONAL_CONTEXT_HTTP_PORT") || "3000";
  const endpoint = `${localHttpBaseUrl(host, port)}/mcp`;
  try {
    const response = await fetcher(endpoint, { signal: AbortSignal.timeout(3_000) });
    if (response.ok) {
      return {
        name: "MCP endpoint",
        status: "pass",
        detail: `${endpoint} returned ${response.status}`,
      };
    }
    if (response.status === 401 || response.status === 403 || response.status === 405) {
      return {
        name: "MCP endpoint",
        status: "warning",
        detail: `${endpoint} is reachable but returned ${response.status}; authentication or the MCP request method may be required`,
      };
    }
    if (response.status === 404) {
      return {
        name: "MCP endpoint",
        status: "fail",
        detail: `${endpoint} returned 404; the MCP route was not found`,
      };
    }
    if (response.status >= 500) {
      return {
        name: "MCP endpoint",
        status: "fail",
        detail: `${endpoint} returned ${response.status}; the server reported an error`,
      };
    }
    return {
      name: "MCP endpoint",
      status: "warning",
      detail: `${endpoint} returned unexpected status ${response.status}; run a real MCP initialize/tools-list probe before client registration`,
    };
  } catch {
    return {
      name: "MCP endpoint",
      status: "warning",
      detail: `${endpoint} is not reachable; start the service before client registration`,
    };
  }
}

function localHttpBaseUrl(host: string, port: string): string {
  return `http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${port}`;
}

function parseJsonObject(value: string): Record<string, unknown> | undefined {
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : undefined;
  } catch {
    return undefined;
  }
}

function readNestedString(
  value: Record<string, unknown> | undefined,
  keys: string[],
): string | undefined {
  let current: unknown = value;
  for (const key of keys) {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : undefined;
}

function findHttpsUrls(value: string): string[] {
  const urls = value.match(/https:\/\/[^\s"\\]+/g) ?? [];
  return [...new Set(urls.map((url) => url.replace(/[},]+$/, "")))];
}

function safelyReadDeviceGrants(
  envText: string,
): { ok: true; value: ReturnType<typeof readDeviceGrants> } | { ok: false; error: string } {
  try {
    return { ok: true, value: readDeviceGrants(envText) };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not parse device grants",
    };
  }
}

function statusLabel(status: CheckStatus): string {
  switch (status) {
    case "pass":
      return "PASS";
    case "warning":
      return "WARN";
    case "fail":
      return "FAIL";
    case "not_checked":
      return "SKIP";
  }
}
