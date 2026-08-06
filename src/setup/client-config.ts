export const supportedClients = ["codex", "openclaw", "hermes", "claude-code"] as const;

export type SupportedClient = (typeof supportedClients)[number];

export function isSupportedClient(value: string): value is SupportedClient {
  return supportedClients.includes(value as SupportedClient);
}

export function renderClientConfig(options: {
  client: SupportedClient;
  endpoint: string;
  tokenEnvName: string;
}): string {
  const displayNames: Record<SupportedClient, string> = {
    codex: "Codex",
    openclaw: "OpenClaw",
    hermes: "Hermes",
    "claude-code": "Claude Code",
  };
  const clientDocs: Record<SupportedClient, string> = {
    codex: "Use Codex's current MCP configuration UI or official documentation for its local configuration surface.",
    openclaw: "Use OpenClaw's current MCP configuration UI or official documentation for its local configuration surface.",
    hermes: "Use Hermes' current MCP registration flow or official documentation for its local configuration surface.",
    "claude-code": "Use Claude Code's current MCP registration flow or official documentation for its local configuration surface.",
  };
  return `# ${displayNames[options.client]} MCP connection profile

MCP name: personal-context
Transport: streamable-http
URL: ${options.endpoint}
Header: Authorization: Bearer <YOUR_DEVICE_TOKEN>

Store the device token in your client's secret store or environment as ${options.tokenEnvName}.
Do not paste a real token into a Git-tracked configuration file.

Registration prompt for ${displayNames[options.client]}:
"Register an MCP server named personal-context using Streamable HTTP at ${options.endpoint}. Send Authorization: Bearer from ${options.tokenEnvName}. After registration, start a new session and call context_routes."

${clientDocs[options.client]}
This command intentionally does not guess or write a client configuration path, because client schemas change and an incorrect guessed path can silently misconfigure access.

Restart/new session: start a new client session after registration.
Verify: call context_routes, then context_bootstrap.
Uninstall: remove the MCP entry from the client, remove its local secret, delete the device grant from .env, then restart the Hub.
Rotate: remove the old device grant, restart the Hub, create a new device ID/token, and register the new token.`;
}

export function firstReadTestPrompt(): string {
  return `First read-only test prompt:
"Use only the personal-context MCP. Call context_routes, then context_bootstrap for the current task. Report the discovered tools, workspaceRevision, current project/state, next actions, source files, and any truncation. Do not call context_closeout in this test."`;
}
