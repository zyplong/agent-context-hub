import path from "node:path";

import { addDeviceGrant } from "../src/setup/device-grants.js";
import { maskSecret, type DeviceScope } from "../src/setup/env-file.js";

const argumentsList = process.argv.slice(2);
if (argumentsList.includes("--help")) {
  printHelp();
  process.exit(0);
}

const deviceId = requiredOption(argumentsList, "--id");
const wantsRead = argumentsList.includes("--read");
const wantsWrite = argumentsList.includes("--write");
const apply = argumentsList.includes("--apply");
const dryRun = argumentsList.includes("--dry-run");
const confirmWrite = argumentsList.includes("--confirm-write");
const envFile = path.resolve(optionValue(argumentsList, "--env-file") ?? ".env");

if (apply && dryRun) {
  throw new Error("Choose either --apply or --dry-run, not both");
}
if (!wantsRead) {
  throw new Error("--read is required. Every device grant includes context:read.");
}
if (wantsWrite && !confirmWrite) {
  throw new Error("Write access requires --confirm-write. Default access is read-only.");
}

const scopes: DeviceScope[] = [
  "context:read",
  ...(wantsWrite ? ["context:write" as const] : []),
];
const result = addDeviceGrant({ envFile, deviceId, scopes, apply: apply && !dryRun });

if (result.dryRun) {
  console.log("Dry run only: .env was not changed.");
  console.log(`Would add ${result.grant.deviceId} with ${result.grant.scopes.join(", ")}.`);
  console.log("Re-run with --apply to generate and save a unique token.");
  process.exit(0);
}

console.log(`Added ${result.grant.deviceId} with ${result.grant.scopes.join(", ")}.`);
console.log(`Backup created: ${result.backupFile}`);
console.log("Device token (shown once; store it in the client secret store, never Git):");
console.log(result.grant.token);
console.log(`Future logs should identify it only as ${maskSecret(result.grant.token)}.`);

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
  console.log(`Usage:
  npm run device:add -- --id DEVICE_ID --read [--dry-run | --apply]
  npm run device:add -- --id DEVICE_ID --read --write --confirm-write --apply

Default mode is a dry run. --apply creates a timestamped .env backup, then adds a unique token.
The full token is printed once only after a successful write.`);
}
