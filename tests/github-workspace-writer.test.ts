import { describe, expect, it, vi } from "vitest";

import { GitHubWorkspaceWriter } from "../src/adapters/github-workspace-writer.js";

describe("GitHubWorkspaceWriter", () => {
  it("creates one atomic, fast-forward-only commit for allowed workspace updates", async () => {
    const fetchImpl = vi.fn(async (input: string | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/git/commits/abc1234")) {
        return jsonResponse({ tree: { sha: "base-tree" } });
      }
      if (url.endsWith("/git/trees")) {
        expect(init).toMatchObject({ method: "POST" });
        expect(JSON.parse(String(init?.body))).toMatchObject({
          base_tree: "base-tree",
          tree: [
            {
              path: "personal-context-workspace/projects/sample-project/CURRENT_STATE.yaml",
              mode: "100644",
              type: "blob",
              content: "status: tested_unit\n",
            },
          ],
        });
        return jsonResponse({ sha: "next-tree" });
      }
      if (url.endsWith("/git/commits")) {
        expect(JSON.parse(String(init?.body))).toMatchObject({
          message: "context: close out sample-project",
          tree: "next-tree",
          parents: ["abc1234"],
        });
        return jsonResponse({ sha: "next-commit", html_url: "https://github.test/commit/next" });
      }
      if (url.endsWith("/git/refs/heads/main")) {
        expect(init).toMatchObject({ method: "PATCH" });
        expect(JSON.parse(String(init?.body))).toEqual({ sha: "next-commit", force: false });
        return jsonResponse({ object: { sha: "next-commit" } });
      }
      throw new Error(`Unexpected request: ${url}`);
    });
    const writer = new GitHubWorkspaceWriter({
      owner: "example-owner",
      repo: "personal-context-workspace",
      rootPath: "personal-context-workspace",
      accessTokenProvider: { getAccessToken: async () => "test-token" },
      fetchImpl: fetchImpl as typeof fetch,
    });

    await expect(
      writer.commit({
        expectedRevision: "github:abc1234",
        message: "context: close out sample-project",
        updates: [
          {
            path: "projects/sample-project/CURRENT_STATE.yaml",
            content: "status: tested_unit\n",
          },
        ],
      }),
    ).resolves.toEqual({
      workspaceRevision: "github:next-commit",
      commitUrl: "https://github.test/commit/next",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it("refuses a stale write when GitHub cannot fast-forward main", async () => {
    const fetchImpl = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith("/git/commits/abc1234")) {
        return jsonResponse({ tree: { sha: "base-tree" } });
      }
      if (url.endsWith("/git/trees")) {
        return jsonResponse({ sha: "next-tree" });
      }
      if (url.endsWith("/git/commits")) {
        return jsonResponse({ sha: "next-commit" });
      }
      return new Response("main moved", { status: 422 });
    });
    const writer = new GitHubWorkspaceWriter({
      owner: "example-owner",
      repo: "personal-context-workspace",
      accessTokenProvider: { getAccessToken: async () => "test-token" },
      fetchImpl: fetchImpl as typeof fetch,
    });

    await expect(
      writer.commit({
        expectedRevision: "github:abc1234",
        message: "context: close out sample-project",
        updates: [{ path: "projects/sample-project/CURRENT_STATE.yaml", content: "status: blocked\n" }],
      }),
    ).rejects.toThrow("GitHub rejected the write because the workspace revision is stale");
  });
});

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}
