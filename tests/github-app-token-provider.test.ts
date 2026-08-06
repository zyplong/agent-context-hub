import { generateKeyPairSync } from "node:crypto";

import { describe, expect, it, vi } from "vitest";

import { GitHubAppInstallationTokenProvider } from "../src/adapters/github-app-token-provider.js";

describe("GitHubAppInstallationTokenProvider", () => {
  it("mints and caches an installation token without exposing the private key", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const fetchImpl = vi.fn(async (input: string | URL, init?: RequestInit) => {
      expect(String(input)).toContain("/app/installations/42/access_tokens");
      expect(String(init?.headers && (init.headers as Record<string, string>).Authorization)).toMatch(
        /^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,
      );
      return new Response(
        JSON.stringify({
          token: "installation-token",
          expires_at: "2099-01-01T00:00:00Z",
        }),
        { status: 201, headers: { "content-type": "application/json" } },
      );
    });
    const provider = new GitHubAppInstallationTokenProvider({
      appId: "123",
      installationId: "42",
      privateKey: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
      fetchImpl: fetchImpl as typeof fetch,
    });

    await expect(provider.getAccessToken()).resolves.toBe("installation-token");
    await expect(provider.getAccessToken()).resolves.toBe("installation-token");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
