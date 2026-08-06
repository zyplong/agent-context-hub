import crypto from "node:crypto";
import fs from "node:fs";

import {
  type DeviceGrant,
  type DeviceScope,
  readDeviceGrants,
  updateDeviceGrants,
  writeEnvFileWithBackup,
} from "./env-file.js";

export interface AddDeviceGrantOptions {
  envFile: string;
  deviceId: string;
  scopes: DeviceScope[];
  apply: boolean;
  generateToken?: () => string;
  now?: () => Date;
}

export interface AddDeviceGrantResult {
  grant: DeviceGrant;
  dryRun: boolean;
  backupFile?: string;
}

export function addDeviceGrant(options: AddDeviceGrantOptions): AddDeviceGrantResult {
  const deviceId = validateDeviceId(options.deviceId);
  const scopes = normalizeScopes(options.scopes);
  if (!fs.existsSync(options.envFile)) {
    throw new Error(`Environment file does not exist: ${options.envFile}`);
  }

  const envText = fs.readFileSync(options.envFile, "utf8");
  const grants = readDeviceGrants(envText);
  if (grants.some((grant) => grant.deviceId === deviceId)) {
    throw new Error(`A device grant already exists for "${deviceId}". Refusing to overwrite it.`);
  }

  const token = (options.generateToken ?? generateDeviceToken)();
  if (token.length < 24) {
    throw new Error("Generated device token is unexpectedly short");
  }
  if (grants.some((grant) => grant.token === token)) {
    throw new Error("Generated device token collides with an existing grant; retry the command");
  }

  const grant: DeviceGrant = { deviceId, token, scopes };
  if (!options.apply) {
    return { grant, dryRun: true };
  }

  const nextContent = updateDeviceGrants(envText, [...grants, grant]);
  const { backupFile } = writeEnvFileWithBackup({
    envFile: options.envFile,
    nextContent,
    timestamp: options.now?.(),
  });
  return { grant, dryRun: false, backupFile };
}

export function generateDeviceToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

function validateDeviceId(value: string): string {
  const trimmed = value.trim();
  if (!/^[a-z0-9][a-z0-9._-]{1,62}$/i.test(trimmed)) {
    throw new Error(
      "Device ID must be 2-63 characters using letters, numbers, dot, underscore, or hyphen",
    );
  }
  return trimmed;
}

function normalizeScopes(scopes: DeviceScope[]): DeviceScope[] {
  const normalized = [...new Set(scopes)];
  if (!normalized.includes("context:read")) {
    throw new Error("Every device must have context:read");
  }
  return normalized;
}
