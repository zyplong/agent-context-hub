import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

const repositoryRoot = fileURLToPath(new URL("..", import.meta.url));
const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("setup command-line tools", () => {
  it("refuses write access without its explicit confirmation and never prints existing tokens", () => {
    const { directory, token } = createEnvFile();

    const result = runScript("device-add.ts", [
      "--id",
      "writer-device",
      "--read",
      "--write",
      "--env-file",
      path.join(directory, ".env"),
    ]);

    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("--confirm-write");
    expect(`${result.stdout}${result.stderr}`).not.toContain(token);
  });

  it("prints a dry-run grant without revealing existing tokens", () => {
    const { directory, token } = createEnvFile();

    const result = runScript("device-add.ts", [
      "--id",
      "reader-device",
      "--read",
      "--dry-run",
      "--env-file",
      path.join(directory, ".env"),
    ]);

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("Dry run only");
    expect(result.stdout).not.toContain(token);
  });

  it("prints a non-secret client profile and a failing preflight exits non-zero", () => {
    const { directory, token } = createEnvFile();
    const client = runScript("print-client-config.ts", [
      "--client",
      "openclaw",
      "--url",
      "https://example.ts.net/mcp",
      "--env-file",
      path.join(directory, ".env"),
    ]);
    const check = runScript("setup-check.ts", [
      "--project-dir",
      directory,
      "--env-file",
      path.join(directory, ".env"),
    ]);

    expect(client.status).toBe(0);
    expect(client.stdout).toContain("streamable-http");
    expect(client.stdout).not.toContain(token);
    expect(check.status).not.toBe(0);
    expect(`${check.stdout}${check.stderr}`).not.toContain(token);
  });
});

function createEnvFile(): { directory: string; token: string } {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "agent-context-hub-cli-"));
  temporaryDirectories.push(directory);
  const token = "existing-device-token-that-must-stay-hidden";
  fs.writeFileSync(path.join(directory, "package.json"), "{}\n");
  fs.writeFileSync(
    path.join(directory, ".env"),
    [
      "PERSONAL_CONTEXT_GITHUB_OWNER=example",
      `PERSONAL_CONTEXT_DEVICE_TOKENS_JSON='[{\"deviceId\":\"existing\",\"token\":\"${token}\",\"scopes\":[\"context:read\"]}]'`,
      "",
    ].join("\n"),
    { mode: 0o600 },
  );
  return { directory, token };
}

function runScript(script: string, argumentsList: string[]) {
  return spawnSync(
    process.execPath,
    ["--import", "tsx", path.join(repositoryRoot, "scripts", script), ...argumentsList],
    { cwd: repositoryRoot, encoding: "utf8" },
  );
}
