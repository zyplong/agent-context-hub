import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { collectSetupCheck, formatSetupCheck } from "../src/setup/setup-check.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("setup check", () => {
  it("reports missing configuration without printing sensitive values", async () => {
    const projectDirectory = createProject("PERSONAL_CONTEXT_GITHUB_OWNER=example\n");
    const report = await collectSetupCheck({
      projectDirectory,
      fetcher: failingFetch,
    });

    expect(report.items).toContainEqual(
      expect.objectContaining({ name: "GitHub App configuration", status: "fail" }),
    );
    expect(formatSetupCheck(report)).not.toContain("example-token-value");
  });

  it("checks a configured local health endpoint without exposing device tokens", async () => {
    const secret = "very-secret-device-token-that-must-not-appear";
    const projectDirectory = createProject("");
    const keyFile = path.join(projectDirectory, "key.pem");
    fs.writeFileSync(keyFile, "not-a-real-private-key\n", { mode: 0o600 });
    fs.writeFileSync(path.join(projectDirectory, ".env"), [
      "PERSONAL_CONTEXT_GITHUB_OWNER=example",
      "PERSONAL_CONTEXT_GITHUB_REPO=workspace",
      "PERSONAL_CONTEXT_GITHUB_APP_ID=123",
      "PERSONAL_CONTEXT_GITHUB_INSTALLATION_ID=456",
      `PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY_FILE=${keyFile}`,
      `PERSONAL_CONTEXT_DEVICE_TOKENS_JSON='[{\"deviceId\":\"read-only\",\"token\":\"${secret}\",\"scopes\":[\"context:read\"]}]'`,
      "PERSONAL_CONTEXT_HTTP_HOST=127.0.0.1",
      "PERSONAL_CONTEXT_HTTP_PORT=3999",
      "",
    ].join("\n"), { mode: 0o600 });
    const report = await collectSetupCheck({
      projectDirectory,
      fetcher: async () => new Response(null, { status: 200 }),
      commandRunner: onlineTailscale,
    });

    expect(report.items).toContainEqual(
      expect.objectContaining({ name: "HTTP health", status: "pass" }),
    );
    expect(report.items).toContainEqual(
      expect.objectContaining({ name: "MCP endpoint", status: "pass" }),
    );
    expect(report.remoteMcpUrl).toBe("https://example-device.ts.net/mcp");
    expect(formatSetupCheck(report)).not.toContain(secret);
  });

  it("rejects permissive .env files and missing private-key files", async () => {
    const projectDirectory = createProject([
      "PERSONAL_CONTEXT_GITHUB_OWNER=example",
      "PERSONAL_CONTEXT_GITHUB_REPO=workspace",
      "PERSONAL_CONTEXT_GITHUB_APP_ID=123",
      "PERSONAL_CONTEXT_GITHUB_INSTALLATION_ID=456",
      "PERSONAL_CONTEXT_GITHUB_APP_PRIVATE_KEY_FILE=/missing/key.pem",
      "PERSONAL_CONTEXT_DEVICE_TOKENS_JSON='[]'",
      "",
    ].join("\n"));
    const envFile = path.join(projectDirectory, ".env");
    fs.chmodSync(envFile, 0o644);

    const report = await collectSetupCheck({ projectDirectory, fetcher: failingFetch });

    expect(report.items).toContainEqual(expect.objectContaining({ name: ".env", status: "fail" }));
    expect(report.items).toContainEqual(
      expect.objectContaining({ name: "GitHub App private key", status: "fail" }),
    );
  });
});

function createProject(envContent: string): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "agent-context-hub-check-"));
  temporaryDirectories.push(directory);
  fs.writeFileSync(path.join(directory, "package.json"), "{}\n");
  fs.writeFileSync(path.join(directory, ".env"), envContent, { mode: 0o600 });
  return directory;
}

async function failingFetch(): Promise<Response> {
  throw new Error("offline");
}

function onlineTailscale(_command: string, args: string[]) {
  if (args.join(" ") === "status --json") {
    return {
      status: 0,
      stdout: JSON.stringify({ BackendState: "Running", Self: { DNSName: "example-device.ts.net." } }),
    };
  }
  if (args.join(" ") === "serve status --json") {
    return {
      status: 0,
      stdout: JSON.stringify({ Web: { "https://example-device.ts.net": { Handlers: {} } } }),
    };
  }
  return { status: 0, stdout: "v1.0.0" };
}
