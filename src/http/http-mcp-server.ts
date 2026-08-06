import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import type { PersonalContext } from "../context/personal-context.js";
import { createPersonalContextMcpServer } from "../mcp/server.js";
import {
  DeviceTokenAuthorizer,
  type DeviceIdentity,
} from "./device-token-authorizer.js";

interface HttpMcpServerOptions {
  context: PersonalContext;
  authorizer: DeviceTokenAuthorizer;
  host?: string;
  port?: number;
  maxSessions?: number;
  maxSessionsPerDevice?: number;
  idleSessionMs?: number;
}

export interface RunningHttpMcpServer {
  url: URL;
  close(): Promise<void>;
}

export async function startHttpMcpServer(
  options: HttpMcpServerOptions,
): Promise<RunningHttpMcpServer> {
  const sessions = new Map<string, McpSession>();
  const maxSessions = options.maxSessions ?? 100;
  const maxSessionsPerDevice = options.maxSessionsPerDevice ?? 4;
  const idleSessionMs = options.idleSessionMs ?? 15 * 60_000;
  const reapTimer = setInterval(() => {
    void reapIdleSessions(sessions, idleSessionMs);
  }, Math.min(idleSessionMs, 60_000));

  const httpServer = createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", "http://localhost");
      if (url.pathname === "/healthz") {
        response.writeHead(200, { "content-type": "application/json" });
        response.end(JSON.stringify({ status: "ok" }));
        return;
      }
      if (url.pathname !== "/mcp") {
        response.writeHead(404).end();
        return;
      }
      if (request.method === "OPTIONS") {
        response.writeHead(204, { Allow: "GET, POST, DELETE, OPTIONS" }).end();
        return;
      }

      const identity = options.authorizer.authorize(
        firstHeader(request.headers.authorization),
        "context:read",
      );
      if (!identity) {
        response.writeHead(401, {
          "content-type": "application/json",
          "www-authenticate": "Bearer",
        });
        response.end(JSON.stringify({ error: "Unauthorized" }));
        return;
      }

      const sessionId = firstHeader(request.headers["mcp-session-id"]);
      const session = sessionId ? sessions.get(sessionId) : undefined;
      if (sessionId && !session) {
        response.writeHead(404, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "Unknown MCP session" }));
        return;
      }
      if (session && session.deviceId !== identity.deviceId) {
        response.writeHead(403, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "MCP session belongs to another device" }));
        return;
      }
      if (!session && request.method !== "POST") {
        response.writeHead(400, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "Create an MCP session with POST" }));
        return;
      }
      if (!sessionId && !hasSessionCapacity(sessions, identity.deviceId, maxSessions, maxSessionsPerDevice)) {
        response.writeHead(429, { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "MCP session limit reached" }));
        return;
      }
      const isNewSession = !session;
      const activeSession = session ?? (await createSession(options.context, sessions, identity));
      activeSession.lastActivityAt = Date.now();
      try {
        await activeSession.transport.handleRequest(request, response);
      } finally {
        if (isNewSession && ![...sessions.values()].includes(activeSession)) {
          await activeSession.server.close();
        }
      }
    } catch (error) {
      if (!response.headersSent) {
        response.writeHead(400, { "content-type": "application/json" });
        response.end(
          JSON.stringify({
            error: error instanceof Error ? error.message : "Bad request",
          }),
        );
      } else {
        response.end();
      }
    }
  });

  const host = options.host ?? "127.0.0.1";
  httpServer.listen(options.port ?? 0, host);
  await once(httpServer, "listening");
  const address = httpServer.address();
  if (!address || typeof address === "string") {
    throw new Error("Unable to determine HTTP MCP server address");
  }

  return {
    url: new URL(`http://${host}:${address.port}`),
    close: async () =>
      closeServer(httpServer, async () => {
        clearInterval(reapTimer);
        await Promise.all([...sessions.values()].map((session) => session.server.close()));
        sessions.clear();
      }),
  };
}

interface McpSession {
  server: ReturnType<typeof createPersonalContextMcpServer>;
  transport: StreamableHTTPServerTransport;
  deviceId: string;
  lastActivityAt: number;
}

async function createSession(
  context: PersonalContext,
  sessions: Map<string, McpSession>,
  identity: DeviceIdentity,
): Promise<McpSession> {
  let session: McpSession;
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: randomUUID,
    enableJsonResponse: true,
    onsessioninitialized: (sessionId) => {
      sessions.set(sessionId, session);
    },
    onsessionclosed: (sessionId) => {
      sessions.delete(sessionId);
    },
  });
  const server = createPersonalContextMcpServer(context, {
    actor: identity.deviceId,
    canCloseout: identity.scopes.includes("context:write"),
  });
  session = {
    server,
    transport,
    deviceId: identity.deviceId,
    lastActivityAt: Date.now(),
  };
  await server.connect(transport);
  return session;
}

function hasSessionCapacity(
  sessions: Map<string, McpSession>,
  deviceId: string,
  maxSessions: number,
  maxSessionsPerDevice: number,
): boolean {
  if (sessions.size >= maxSessions) {
    return false;
  }
  return (
    [...sessions.values()].filter((session) => session.deviceId === deviceId)
      .length < maxSessionsPerDevice
  );
}

async function reapIdleSessions(
  sessions: Map<string, McpSession>,
  idleSessionMs: number,
): Promise<void> {
  const cutoff = Date.now() - idleSessionMs;
  const expired = [...sessions.entries()].filter(
    ([, session]) => session.lastActivityAt < cutoff,
  );
  await Promise.all(
    expired.map(async ([sessionId, session]) => {
      sessions.delete(sessionId);
      await session.server.close();
    }),
  );
}

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function closeServer(server: Server, closeMcp: () => Promise<void>): Promise<void> {
  await closeMcp();
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}
