import fs from "node:fs";

import { z } from "zod";

import { GitHubAppInstallationTokenProvider } from "../adapters/github-app-token-provider.js";
import { GitHubWorkspaceSource } from "../adapters/github-workspace-source.js";
import { GitHubWorkspaceWriter } from "../adapters/github-workspace-writer.js";
import { PersonalContext } from "../context/personal-context.js";
import { DeviceTokenAuthorizer } from "./device-token-authorizer.js";
import { startHttpMcpServer } from "./http-mcp-server.js";

const grantSchema = z.object({
  deviceId: z.string().min(1),
  token: z.string().min(24),
  scopes: z.array(z.enum(["context:read", "context:write"])).min(1),
});

const configSchema = z.object({
  owner: z.string().min(1),
  repo: z.string().min(1),
  rootPath: z.string().default(""),
  appId: z.string().min(1),
  installationId: z.string().min(1),
  privateKey: z.string().min(1),
  deviceGrants: z.array(grantSchema).min(1),
  host: z.string().min(1),
  port: z.number().int().min(1).max(65_535),
});

const config = loadConfig(process.env);
const tokenProvider = new GitHubAppInstallationTokenProvider({
  appId: config.appId,
  installationId: config.installationId,
  privateKey: config.privateKey,
});
const context = new PersonalContext(
  new GitHubWorkspaceSource({
    owner: config.owner,
    repo: config.repo,
    rootPath: config.rootPath,
    accessTokenProvider: tokenProvider,
  }),
  {
    writer: new GitHubWorkspaceWriter({
      owner: config.owner,
      repo: config.repo,
      rootPath: config.rootPath,
      accessTokenProvider: tokenProvider,
    }),
  },
);
const server = await startHttpMcpServer({
  context,
  authorizer: new DeviceTokenAuthorizer(config.deviceGrants),
  host: config.host,
  port: config.port,
});

console.error(`Agent Context Hub listening at ${server.url}mcp`);

async function shutdown(): Promise<void> {
  await server.close();
  process.exit(0);
}

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

function loadConfig(environment: NodeJS.ProcessEnv) {
  const grantsText = environment.PERSONAL_CONTEXT_DEVICE_TOKENS_JSON;
  if (!grantsText) {
    throw new Error("PERSONAL_CONTEXT_DEVICE_TOKENS_JSON is required");
  }

  let deviceGrants: unknown;
  try {
    deviceGrants = JSON.parse(grantsText);
  } catch {
    throw new Error("PERSONAL_CONTEXT_DEVICE_TOKENS_JSON must be valid JSON");
  }

  const writeDeviceIds = parseWriteDeviceIds(
    environment.PERSONAL_CONTEXT_WRITE_DEVICE_IDS,
  );
  const privateKey = environment.PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY?.replaceAll(
    "\\n",
    "\n",
  ) ?? readPrivateKeyFile(environment.PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY_FILE);

  return configSchema.parse({
    owner: environment.PERSONAL_CONTEXT_GITHUB_OWNER,
    repo: environment.PERSONAL_CONTEXT_GITHUB_REPO,
    rootPath: environment.PERSONAL_CONTEXT_GITHUB_ROOT_PATH,
    appId: environment.PERSONAL_CONTEXT_GITHUB_APP_ID,
    installationId: environment.PERSONAL_CONTEXT_GITHUB_INSTALLATION_ID,
    privateKey,
    deviceGrants: addWriteScopes(deviceGrants, writeDeviceIds),
    host: environment.PERSONAL_CONTEXT_HTTP_HOST ?? "127.0.0.1",
    port: Number(environment.PERSONAL_CONTEXT_HTTP_PORT ?? "3000"),
  });
}

function parseWriteDeviceIds(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((deviceId) => deviceId.trim())
    .filter(Boolean);
}

function addWriteScopes(deviceGrants: unknown, writeDeviceIds: string[]) {
  const parsedGrants = z.array(grantSchema).min(1).parse(deviceGrants);
  const knownDeviceIds = new Set(parsedGrants.map(({ deviceId }) => deviceId));
  const unknownDeviceIds = writeDeviceIds.filter(
    (deviceId) => !knownDeviceIds.has(deviceId),
  );
  if (unknownDeviceIds.length > 0) {
    throw new Error(
      `PERSONAL_CONTEXT_WRITE_DEVICE_IDS contains unknown device IDs: ${unknownDeviceIds.join(", ")}`,
    );
  }
  const writeDeviceIdSet = new Set(writeDeviceIds);
  return parsedGrants.map((grant) => ({
    ...grant,
    scopes: writeDeviceIdSet.has(grant.deviceId)
      ? [...new Set([...grant.scopes, "context:write"])]
      : grant.scopes,
  }));
}

function readPrivateKeyFile(filePath: string | undefined): string | undefined {
  if (!filePath) {
    return undefined;
  }
  return fs.readFileSync(filePath, "utf8");
}
