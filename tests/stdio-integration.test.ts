import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  getDefaultEnvironment,
  StdioClientTransport,
} from "@modelcontextprotocol/sdk/client/stdio.js";
import { describe, expect, it } from "vitest";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const fixtureRoot = fileURLToPath(
  new URL("./fixtures/workspace", import.meta.url),
);

describe("stdio MCP entrypoint", () => {
  it("serves context_bootstrap through a spawned MCP process", async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", "src/index.ts"],
      cwd: projectRoot,
      env: {
        ...getDefaultEnvironment(),
        PERSONAL_CONTEXT_WORKSPACE: fixtureRoot,
      },
      stderr: "pipe",
    });
    const client = new Client({ name: "stdio-test", version: "0.1.0" });

    await client.connect(transport);
    try {
      const response = await client.callTool({
        name: "context_bootstrap",
        arguments: {
          task: "检查 Sample Project 并修改代码",
          project_hint: "sample-project",
        },
      });

      expect(response.isError).not.toBe(true);
      expect(response.structuredContent).toMatchObject({
        route: "sample_project_code",
      });
    } finally {
      await client.close();
    }
  });
});
