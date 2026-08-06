import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { FileSystemWorkspaceSource } from "./adapters/filesystem-workspace-source.js";
import { PersonalContext } from "./context/personal-context.js";
import { createPersonalContextMcpServer } from "./mcp/server.js";

const workspaceRoot = process.env.PERSONAL_CONTEXT_WORKSPACE;

if (!workspaceRoot) {
  console.error(
    "PERSONAL_CONTEXT_WORKSPACE must point to a personal-context-workspace directory.",
  );
  process.exit(1);
}

const context = new PersonalContext(
  new FileSystemWorkspaceSource(workspaceRoot),
);
const server = createPersonalContextMcpServer(context);
const transport = new StdioServerTransport();

await server.connect(transport);
