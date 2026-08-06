import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { describe, expect, it } from "vitest";

import { FileSystemWorkspaceSource } from "../src/adapters/filesystem-workspace-source.js";
import { PersonalContext } from "../src/context/personal-context.js";
import type { WorkspaceWriteRequest } from "../src/domain/context.js";
import { DeviceTokenAuthorizer } from "../src/http/device-token-authorizer.js";
import { startHttpMcpServer } from "../src/http/http-mcp-server.js";

const fixtureRoot = fileURLToPath(
  new URL("./fixtures/workspace", import.meta.url),
);

describe("Streamable HTTP MCP server", () => {
  it("lets separate devices read the same context revision and rejects requests without a token", async () => {
    const writes: WorkspaceWriteRequest[] = [];
    const server = await startHttpMcpServer({
      context: new PersonalContext(
        new FileSystemWorkspaceSource(fixtureRoot),
        {
          writer: {
            commit: async (request) => {
              writes.push(request);
              return { workspaceRevision: "github:http-closeout" };
            },
          },
        },
      ),
      authorizer: new DeviceTokenAuthorizer([
        {
          deviceId: "codex-laptop",
          token: "device-token-a",
          scopes: ["context:read", "context:write"],
        },
        {
          deviceId: "claude-desktop",
          token: "device-token-b",
          scopes: ["context:read"],
        },
      ]),
    });
    const endpoint = new URL("/mcp", server.url);
    const transport = new StreamableHTTPClientTransport(endpoint, {
      requestInit: { headers: { Authorization: "Bearer device-token-a" } },
    });
    const client = new Client({ name: "http-test", version: "0.1.0" });
    const secondTransport = new StreamableHTTPClientTransport(endpoint, {
      requestInit: { headers: { Authorization: "Bearer device-token-b" } },
    });
    const secondClient = new Client({ name: "second-http-test", version: "0.1.0" });

    try {
      await client.connect(transport);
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

      const firstStructured = response.structuredContent as Record<string, unknown>;
      const baseRevision = firstStructured.workspaceRevision as string;
      const closeout = await client.callTool({
        name: "context_closeout",
        arguments: {
          project_hint: "sample-project",
          route_hint: "sample_project_code",
          base_revision: baseRevision,
          summary: "通过 HTTP 同步项目状态。",
          status: "in_progress",
          evidence: [],
          next_actions: [],
        },
      });
      expect(closeout.isError).not.toBe(true);
      expect(closeout.structuredContent).toMatchObject({
        workspaceRevision: "github:http-closeout",
      });
      expect(writes).toHaveLength(1);

      await secondClient.connect(secondTransport);
      const secondResponse = await secondClient.callTool({
        name: "context_bootstrap",
        arguments: {
          task: "检查 Sample Project 并修改代码",
          project_hint: "sample-project",
        },
      });
      expect(secondResponse.structuredContent).toMatchObject({
        workspaceRevision: firstStructured.workspaceRevision,
      });

      const forbiddenCloseout = await secondClient.callTool({
        name: "context_closeout",
        arguments: {
          project_hint: "sample-project",
          route_hint: "sample_project_code",
          base_revision: baseRevision,
          summary: "尝试回写项目状态。",
          status: "in_progress",
          evidence: [],
          next_actions: [],
        },
      });
      expect(forbiddenCloseout.isError).toBe(true);
      expect(forbiddenCloseout.structuredContent).toMatchObject({
        error: { code: "CONTEXT_CLOSEOUT_FORBIDDEN" },
      });

      const unauthenticated = await fetch(endpoint, { method: "POST" });
      expect(unauthenticated.status).toBe(401);
    } finally {
      await secondClient.close();
      await client.close();
      await server.close();
    }
  });
});
