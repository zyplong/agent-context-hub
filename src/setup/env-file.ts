import fs from "node:fs";
import path from "node:path";

export type DeviceScope = "context:read" | "context:write";

export interface DeviceGrant {
  deviceId: string;
  token: string;
  scopes: DeviceScope[];
}

const DEVICE_GRANTS_KEY = "PERSONAL_CONTEXT_DEVICE_TOKENS_JSON";

export function readDeviceGrants(envText: string): DeviceGrant[] {
  const value = readEnvValue(envText, DEVICE_GRANTS_KEY);
  if (!value) {
    return [];
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(`${DEVICE_GRANTS_KEY} must contain valid JSON`);
  }

  if (!Array.isArray(parsed)) {
    throw new Error(`${DEVICE_GRANTS_KEY} must be a JSON array`);
  }

  return parsed.map((grant, index) => parseDeviceGrant(grant, index));
}

export function updateDeviceGrants(envText: string, grants: DeviceGrant[]): string {
  const serialized = JSON.stringify(grants);
  return upsertEnvValue(envText, DEVICE_GRANTS_KEY, `'${serialized}'`);
}

export function readEnvValue(envText: string, key: string): string | undefined {
  const line = envText
    .split(/\r?\n/)
    .find((candidate) => candidate.startsWith(`${key}=`));
  if (!line) {
    return undefined;
  }

  const raw = line.slice(key.length + 1).trim();
  if (
    raw.length >= 2 &&
    ((raw.startsWith("'") && raw.endsWith("'")) ||
      (raw.startsWith('"') && raw.endsWith('"')))
  ) {
    return raw.slice(1, -1);
  }
  return raw;
}

export function upsertEnvValue(envText: string, key: string, encodedValue: string): string {
  const newline = envText.includes("\r\n") ? "\r\n" : "\n";
  const lines = envText.split(/\r?\n/);
  const lineIndex = lines.findIndex((line) => line.startsWith(`${key}=`));
  const assignment = `${key}=${encodedValue}`;

  if (lineIndex === -1) {
    const hasFinalNewline = envText.endsWith("\n") || envText.endsWith("\r");
    return `${envText}${hasFinalNewline || !envText ? "" : newline}${assignment}${newline}`;
  }

  lines[lineIndex] = assignment;
  return lines.join(newline);
}

export function writeEnvFileWithBackup(options: {
  envFile: string;
  nextContent: string;
  timestamp?: Date;
}): { backupFile: string } {
  const { envFile, nextContent, timestamp = new Date() } = options;
  const timestampSuffix = timestamp.toISOString().replaceAll(/[:.]/g, "-");
  const backupFile = `${envFile}.backup-${timestampSuffix}`;
  const directory = path.dirname(envFile);
  const temporaryFile = path.join(
    directory,
    `.${path.basename(envFile)}.agent-context-hub-${process.pid}.tmp`,
  );

  fs.copyFileSync(envFile, backupFile, fs.constants.COPYFILE_EXCL);
  fs.chmodSync(backupFile, 0o600);
  try {
    fs.writeFileSync(temporaryFile, nextContent, { encoding: "utf8", mode: 0o600 });
    fs.renameSync(temporaryFile, envFile);
  } catch (error) {
    fs.rmSync(temporaryFile, { force: true });
    throw error;
  }

  return { backupFile };
}

export function maskSecret(value: string): string {
  if (value.length <= 8) {
    return "********";
  }
  return `${value.slice(0, 4)}…${value.slice(-4)}`;
}

function parseDeviceGrant(value: unknown, index: number): DeviceGrant {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Device grant ${index + 1} must be an object`);
  }

  const candidate = value as Record<string, unknown>;
  const deviceId = candidate.deviceId;
  const token = candidate.token;
  const scopes = candidate.scopes;
  if (typeof deviceId !== "string" || !deviceId.trim()) {
    throw new Error(`Device grant ${index + 1} has an invalid deviceId`);
  }
  if (typeof token !== "string" || token.length < 24) {
    throw new Error(`Device grant ${index + 1} has an invalid token`);
  }
  if (
    !Array.isArray(scopes) ||
    scopes.length === 0 ||
    scopes.some((scope) => scope !== "context:read" && scope !== "context:write")
  ) {
    throw new Error(`Device grant ${index + 1} has invalid scopes`);
  }

  return { deviceId, token, scopes: [...new Set(scopes)] as DeviceScope[] };
}
