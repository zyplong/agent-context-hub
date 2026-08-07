import path from "node:path";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

import { addDeviceGrant } from "../src/setup/device-grants.js";
import { firstReadTestPrompt, isSupportedClient, renderClientConfig, supportedClients } from "../src/setup/client-config.js";
import { collectSetupCheck, formatSetupCheck } from "../src/setup/setup-check.js";

const argumentsList = process.argv.slice(2);
if (argumentsList.includes("--help")) {
  printHelp();
  process.exit(0);
}

const dryRun = argumentsList.includes("--dry-run");
const projectDirectory = path.resolve(optionValue(argumentsList, "--project-dir") ?? process.cwd());
const envFile = path.resolve(optionValue(argumentsList, "--env-file") ?? path.join(projectDirectory, ".env"));
const report = await collectSetupCheck({ projectDirectory, envFile });
console.log(formatSetupCheck(report));

if (dryRun) {
  console.log("\nDry run complete. No configuration, tokens, services, or client files were changed.");
  printNextSteps();
  process.exit(report.items.some((item) => item.status === "fail") ? 1 : 0);
}

if (report.items.some((item) => item.status === "fail")) {
  console.log("\nThe wizard stopped because one or more required checks failed. Warnings do not block setup. No changes were made.");
  printNextSteps();
  process.exit(1);
}

const warnings = report.items.filter((item) => item.status === "warning" || item.status === "not_checked");
if (warnings.length > 0) {
  console.log("\nSetup can continue with warnings. Review the items above before granting write access or registering clients.");
}

if (!input.isTTY || !output.isTTY) {
  console.log("\nNon-interactive terminal detected. No changes were made.");
  console.log("Use --dry-run for diagnostics, or run device:add --apply from an interactive terminal.");
  process.exit(report.items.some((item) => item.status === "fail") ? 1 : 0);
}

const readline = createInterface({ input, output });
try {
  const shouldAddDevice = await confirm(
    readline,
    "\nAdd one new read-only device token now? [y/N] ",
  );
  if (!shouldAddDevice) {
    console.log("No changes were made.");
    printNextSteps();
    process.exit(report.items.some((item) => item.status === "fail") ? 1 : 0);
  }

  const deviceId = (await readline.question("Device ID (for example codex-macbook): ")).trim();
  const wantsWrite = await confirm(
    readline,
    "Grant context:write as well as context:read? [y/N] ",
  );
  if (wantsWrite) {
    const confirmedWrite = await confirm(
      readline,
      "Write access can update allowed project state. Confirm write access? [y/N] ",
    );
    if (!confirmedWrite) {
      console.log("Write access was not confirmed; no changes were made.");
      process.exit(0);
    }
  }
  const finalConfirmation = await confirm(
    readline,
    `Create a token for ${deviceId} in ${envFile} and make a backup first? [y/N] `,
  );
  if (!finalConfirmation) {
    console.log("No changes were made.");
    process.exit(0);
  }

  const result = addDeviceGrant({
    envFile,
    deviceId,
    scopes: wantsWrite ? ["context:read", "context:write"] : ["context:read"],
    apply: true,
  });
  console.log(`\nAdded ${result.grant.deviceId}. Backup: ${result.backupFile}`);
  console.log("Device token (shown once; store it in that client's secret store):");
  console.log(result.grant.token);
  const requestedClient = (await readline.question(`Client (${supportedClients.join("/")}): `)).trim();
  if (!isSupportedClient(requestedClient)) {
    throw new Error(`Unsupported client: ${requestedClient}. No client configuration was generated.`);
  }
  if (!report.remoteMcpUrl) {
    throw new Error("No Tailscale MCP URL was discovered. No client configuration was generated.");
  }
  console.log(`\n${renderClientConfig({
    client: requestedClient,
    endpoint: report.remoteMcpUrl,
    tokenEnvName: "PERSONAL_CONTEXT_DEVICE_TOKEN",
  })}`);
  console.log(`\n${firstReadTestPrompt()}`);
} finally {
  readline.close();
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

async function confirm(readline: ReturnType<typeof createInterface>, question: string): Promise<boolean> {
  return (await readline.question(question)).trim().toLowerCase() === "y";
}

function printNextSteps(): void {
  console.log(`
Next steps:
1. Create or locate a private workspace from templates/agent-context-workspace.
2. Fill .env with GitHub App settings and a private-key file path; never commit it.
3. Run npm run device:add -- --id DEVICE_ID --read --apply for each client.
4. Use npm run setup:print-client -- --client CLIENT --url https://YOUR_HOST/mcp.
5. Register the MCP and perform the first read-only test.`);
}

function printHelp(): void {
  console.log(`Usage: npm run setup:interactive -- [--dry-run] [--project-dir PATH] [--env-file PATH]

The wizard first performs read-only checks. Failures block setup; warnings are shown but do not block the next stage. It only creates a device token after explicit interactive confirmation, creates a backup first, and prints the full token once.`);
}
