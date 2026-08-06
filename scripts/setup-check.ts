import path from "node:path";

import { collectSetupCheck, formatSetupCheck } from "../src/setup/setup-check.js";

const argumentsList = process.argv.slice(2);
const envFile = optionValue(argumentsList, "--env-file");
const projectDirectory = path.resolve(optionValue(argumentsList, "--project-dir") ?? process.cwd());

if (argumentsList.includes("--help")) {
  printHelp();
  process.exit(0);
}

const report = await collectSetupCheck({
  projectDirectory,
  envFile: envFile ? path.resolve(envFile) : undefined,
});
console.log(formatSetupCheck(report));

if (report.items.some((item) => item.status === "fail")) {
  process.exitCode = 1;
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

function printHelp(): void {
  console.log(`Usage: npm run setup:check -- [--project-dir PATH] [--env-file PATH]

Read-only preflight check. It never prints tokens, private keys, or .env contents.`);
}
