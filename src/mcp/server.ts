import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  ContextCloseoutError,
  ContextRouteError,
  type PersonalContext,
} from "../context/personal-context.js";

export interface PersonalContextMcpServerOptions {
  actor?: string;
  canCloseout?: boolean;
}

export function createPersonalContextMcpServer(
  context: PersonalContext,
  options: PersonalContextMcpServerOptions = {},
): McpServer {
  const server = new McpServer({
    name: "agent-context-hub",
    version: "0.1.0",
  });

  server.registerTool(
    "context_bootstrap",
    {
      title: "Bootstrap personal context",
      description:
        "Load current personal context for a task. Omit project_hint to read common identity and rules only; use route_hint when a project has multiple task-specific routes.",
      inputSchema: {
        task: z.string().min(1),
        project_hint: z.string().min(1).optional(),
        route_hint: z.string().min(1).optional(),
        max_chars: z.number().int().positive().max(100_000).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ task, project_hint, route_hint, max_chars }) => {
      try {
        const pack = await context.bootstrap({
          task,
          projectHint: project_hint,
          routeHint: route_hint,
          maxChars: max_chars,
        });
        return success({ ...pack });
      } catch (error) {
        return routeError(error);
      }
    },
  );

  server.registerTool(
    "context_closeout",
    {
      title: "Synchronize completed project context",
      description:
        "Compress a completed, paused, or blocked task into evidence-backed project state and synchronize only files explicitly allowed by the route write policy.",
      inputSchema: {
        project_hint: z.string().min(1),
        route_hint: z.string().min(1).optional(),
        base_revision: z.string().min(1),
        summary: z.string().min(1).max(4_000),
        status: z.enum([
          "planned",
          "in_progress",
          "implemented",
          "tested_unit",
          "tested_mock",
          "tested_live",
          "blocked",
          "completed",
          "deprecated",
        ]),
        evidence: z.array(z.string().min(1).max(1_000)).max(20),
        next_actions: z.array(z.string().min(1).max(1_000)).max(20),
        proposed_updates: z.array(z.string().min(1).max(1_000)).max(20).optional(),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({
      project_hint,
      route_hint,
      base_revision,
      summary,
      status,
      evidence,
      next_actions,
      proposed_updates,
    }) => {
      if (!options.canCloseout) {
        return closeoutForbidden();
      }
      try {
        return success({
          ...(await context.closeout(
            {
              projectHint: project_hint,
              routeHint: route_hint,
              baseRevision: base_revision,
              summary,
              status,
              evidence,
              nextActions: next_actions,
              proposedUpdates: proposed_updates,
            },
            options.actor,
          )),
        });
      } catch (error) {
        return error instanceof ContextRouteError
          ? routeError(error)
          : closeoutError(error);
      }
    },
  );

  server.registerTool(
    "context_routes",
    {
      title: "Discover personal context routes",
      description:
        "List canonical project IDs, exact aliases, task aliases, and route names before choosing project_hint or route_hint.",
      inputSchema: {},
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async () => success({ ...(await context.routes()) }),
  );

  server.registerTool(
    "context_review_candidate",
    {
      title: "Review a proposed context update",
      description:
        "Accept, reject, or supersede one pending candidate update. This records a human-reviewed lifecycle decision in CANDIDATE_UPDATES.yaml and never promotes the candidate into formal project state automatically.",
      inputSchema: {
        project_hint: z.string().min(1),
        route_hint: z.string().min(1).optional(),
        base_revision: z.string().min(1),
        candidate_id: z.string().min(1),
        status: z.enum(["accepted", "rejected", "superseded"]),
        resolution_note: z.string().min(1).max(1_000).optional(),
      },
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ project_hint, route_hint, base_revision, candidate_id, status, resolution_note }) => {
      if (!options.canCloseout) {
        return closeoutForbidden();
      }
      try {
        return success({
          ...(await context.reviewCandidate(
            {
              projectHint: project_hint,
              routeHint: route_hint,
              baseRevision: base_revision,
              candidateId: candidate_id,
              status,
              resolutionNote: resolution_note,
            },
            options.actor,
          )),
        });
      } catch (error) {
        return error instanceof ContextRouteError
          ? routeError(error)
          : closeoutError(error);
      }
    },
  );

  server.registerTool(
    "context_query",
    {
      title: "Query personal context",
      description:
        "Search the current personal context within explicit scopes and return traceable source excerpts.",
      inputSchema: {
        query: z.string().min(1),
        scopes: z.array(z.string().min(1)).max(20).optional(),
        max_chars: z.number().int().positive().max(100_000).optional(),
      },
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ query, scopes, max_chars }) => {
      const result = await context.query({
        query,
        scopes,
        maxChars: max_chars,
      });
      return success({ ...result });
    },
  );

  return server;
}

function success(structuredContent: Record<string, unknown>) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(structuredContent, null, 2),
      },
    ],
    structuredContent,
  };
}

function routeError(error: unknown) {
  if (!(error instanceof ContextRouteError)) {
    throw error;
  }

  const structuredContent = { error: error.details };
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(structuredContent, null, 2),
      },
    ],
    structuredContent,
  };
}

function closeoutForbidden() {
  const structuredContent = {
    error: {
      code: "CONTEXT_CLOSEOUT_FORBIDDEN",
      message: "This device token does not have context:write permission.",
    },
  };
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(structuredContent, null, 2),
      },
    ],
    structuredContent,
  };
}

function closeoutError(error: unknown) {
  if (!(error instanceof ContextCloseoutError)) {
    throw error;
  }
  const structuredContent = { error: error.details };
  return {
    isError: true,
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(structuredContent, null, 2),
      },
    ],
    structuredContent,
  };
}
