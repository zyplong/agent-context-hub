import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { addDeviceGrant } from "../src/setup/device-grants.js";
import { maskSecret, readDeviceGrants } from "../src/setup/env-file.js";

const temporaryDirectories: string[] = [];

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe("device grant setup", () => {
  it("defaults to a dry run and never modifies .env", () => {
    const envFile = createEnvFile();
    const before = fs.readFileSync(envFile, "utf8");

    const result = addDeviceGrant({
      envFile,
      deviceId: "codex-macbook",
      scopes: ["context:read"],
      apply: false,
      generateToken: () => "a".repeat(43),
    });

    expect(result).toMatchObject({
      dryRun: true,
      grant: { deviceId: "codex-macbook", scopes: ["context:read"] },
    });
    expect(fs.readFileSync(envFile, "utf8")).toBe(before);
    expect(fs.readdirSync(path.dirname(envFile))).toEqual([".env"]);
  });

  it("backs up .env before adding a unique read-only device grant", () => {
    const envFile = createEnvFile();

    const result = addDeviceGrant({
      envFile,
      deviceId: "hermes-mac-mini",
      scopes: ["context:read"],
      apply: true,
      generateToken: () => "b".repeat(43),
      now: () => new Date("2026-08-06T12:00:00.000Z"),
    });

    expect(result.dryRun).toBe(false);
    expect(result.backupFile).toBe(`${envFile}.backup-2026-08-06T12-00-00-000Z`);
    expect(fs.existsSync(result.backupFile!)).toBe(true);
    expect(fs.statSync(result.backupFile!).mode & 0o777).toBe(0o600);
    expect(readDeviceGrants(fs.readFileSync(envFile, "utf8"))).toEqual([
      {
        deviceId: "existing-device",
        token: "x".repeat(43),
        scopes: ["context:read"],
      },
      {
        deviceId: "hermes-mac-mini",
        token: "b".repeat(43),
        scopes: ["context:read"],
      },
    ]);
  });

  it("refuses duplicate device IDs and grants write only when explicitly requested", () => {
    const envFile = createEnvFile();

    expect(() =>
      addDeviceGrant({
        envFile,
        deviceId: "existing-device",
        scopes: ["context:read"],
        apply: true,
      }),
    ).toThrow('A device grant already exists for "existing-device"');

    const result = addDeviceGrant({
      envFile,
      deviceId: "codex-writer",
      scopes: ["context:read", "context:write"],
      apply: false,
      generateToken: () => "w".repeat(43),
    });
    expect(result.grant.scopes).toEqual(["context:read", "context:write"]);
  });

  it("masks secrets in reports", () => {
    expect(maskSecret("abcdefghijklmnop")).toBe("abcd…mnop");
    expect(maskSecret("short")).toBe("********");
  });
});

function createEnvFile(): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "agent-context-hub-"));
  temporaryDirectories.push(directory);
  const envFile = path.join(directory, ".env");
  fs.writeFileSync(
    envFile,
    [
      "PERSONAL_CONTEXT_GITHUB_OWNER=example-owner",
      `PERSONAL_CONTEXT_DEVICE_TOKENS_JSON='[{\"deviceId\":\"existing-device\",\"token\":\"${"x".repeat(43)}\",\"scopes\":[\"context:read\"]}]'`,
      "",
    ].join("\n"),
    { mode: 0o600 },
  );
  return envFile;
}
