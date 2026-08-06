import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";

import { FileSystemWorkspaceSource } from "../src/adapters/filesystem-workspace-source.js";
import { PersonalContext } from "../src/context/personal-context.js";
import { createPersonalContextMcpServer } from "../src/mcp/server.js";
import type { WorkspaceWriteRequest } from "../src/domain/context.js";

const fixtureRoot = fileURLToPath(
  new URL("./fixtures/workspace", import.meta.url),
);

describe("Agent Context Hub server", () => {
  it("exposes discovery, bootstrap, and query through the MCP client interface", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );
    const server = createPersonalContextMcpServer(context);
    const client = new Client({ name: "test-client", version: "0.1.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    try {
      const tools = await client.listTools();
      expect(tools.tools.map((tool) => tool.name).sort()).toEqual([
        "context_bootstrap",
        "context_closeout",
        "context_query",
        "context_review_candidate",
        "context_routes",
      ]);

      const routesResponse = await client.callTool({
        name: "context_routes",
        arguments: {},
      });
      expect(routesResponse.isError).not.toBe(true);
      expect(routesResponse.structuredContent).toMatchObject({
        workspaceRevision: expect.any(String),
      });
      expect(
        (routesResponse.structuredContent as { routes: unknown[] }).routes,
      ).toContainEqual(
        expect.objectContaining({
          route: "sample_project_code",
          projectId: "sample-project",
        }),
      );

      const response = await client.callTool({
        name: "context_bootstrap",
        arguments: {
          task: "检查 Sample Project 的真实主链路并修改代码",
          project_hint: "sample-project",
          max_chars: 12_000,
        },
      });

      expect(response.isError).not.toBe(true);
      expect(response.structuredContent).toMatchObject({
        projectId: "sample-project",
        route: "sample_project_code",
      });

      const unresolvedRoute = await client.callTool({
        name: "context_bootstrap",
        arguments: {
          task: "请处理这个项目",
          project_hint: "does-not-exist",
        },
      });
      expect(unresolvedRoute.isError).toBe(true);
      expect(unresolvedRoute.structuredContent).toMatchObject({
        error: {
          code: "CONTEXT_ROUTE_UNRESOLVED",
          projectHint: "does-not-exist",
          availableRoutes: expect.arrayContaining(["sample_project_code"]),
        },
      });

      const queryResponse = await client.callTool({
        name: "context_query",
        arguments: {
          query: "用户对真实环境验证有什么要求？",
          scopes: ["rules"],
          max_chars: 2_000,
        },
      });

      expect(queryResponse.isError).not.toBe(true);
      expect(queryResponse.structuredContent).toMatchObject({
        matches: [
          {
            path: "rules/EVIDENCE_POLICY.md",
            evidenceLevel: "Repository-observed",
          },
        ],
      });

      const rejectedQuery = await client.callTool({
        name: "context_query",
        arguments: {
          query: "secret",
          scopes: ["../outside"],
        },
      });
      expect(rejectedQuery.isError).toBe(true);
    } finally {
      await client.close();
      await server.close();
    }
  });
});

describe("context_closeout MCP tool", () => {
  it("returns a committed project handoff only to a write-authorized device", async () => {
    const writes: WorkspaceWriteRequest[] = [];
    const baseRevision = await new FileSystemWorkspaceSource(
      fixtureRoot,
    ).createSnapshot().then((snapshot) => snapshot.revision);
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
      {
        writer: {
          commit: async (request) => {
            writes.push(request);
            return { workspaceRevision: "github:closeout" };
          },
        },
      },
    );
    const server = createPersonalContextMcpServer(context, {
      actor: "hermes-home",
      canCloseout: true,
    });
    const client = new Client({ name: "closeout-client", version: "0.1.0" });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([
      server.connect(serverTransport),
      client.connect(clientTransport),
    ]);

    try {
      const response = await client.callTool({
        name: "context_closeout",
        arguments: {
          project_hint: "sample-project",
          route_hint: "sample_project_code",
          base_revision: baseRevision,
          summary: "完成 MCP 回写工具。",
          status: "tested_unit",
          evidence: ["npm test passed"],
          next_actions: ["在 Hermes 上验证"],
          proposed_updates: ["在另一台设备上进行真实连接测试。"],
        },
      });

      expect(response.isError).not.toBe(true);
      expect(response.structuredContent).toMatchObject({
        projectId: "sample-project",
        workspaceRevision: "github:closeout",
      });
      expect(writes).toHaveLength(1);
    } finally {
      await client.close();
      await server.close();
    }
  });
});
