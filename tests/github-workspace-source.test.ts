import { Buffer } from "node:buffer";

import { describe, expect, it, vi } from "vitest";

import { GitHubWorkspaceSource } from "../src/adapters/github-workspace-source.js";
import { PersonalContext } from "../src/context/personal-context.js";

const encoded = (value: string) => Buffer.from(value).toString("base64");

describe("GitHubWorkspaceSource", () => {
  it("materializes a private repository commit as one traceable workspace snapshot", async () => {
    const blobs: Record<string, string> = {
      context: "common:\n  always_read:\n    - profile/RESPONSE_PREFERENCES.md\nroutes:\n  sample_project_code:\n    read:\n      - projects/sample-project/CURRENT_STATE.yaml\n",
      profile: "# Preferences\n请使用中文。\n",
      project: "project: Sample Project\nstatus: in_progress\n",
    };
    const fetchImpl = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith("/commits/main")) {
        return jsonResponse({
          sha: "commit-sha",
          commit: {
            committer: { date: "2026-08-05T00:00:00Z" },
            tree: { sha: "tree-sha" },
          },
        });
      }
      if (url.endsWith("/git/trees/tree-sha?recursive=1")) {
        return jsonResponse({
          truncated: false,
          tree: [
            { path: "context-map.yaml", type: "blob", sha: "context", size: 120 },
            { path: "profile/RESPONSE_PREFERENCES.md", type: "blob", sha: "profile", size: 30 },
            { path: "projects/sample-project/CURRENT_STATE.yaml", type: "blob", sha: "project", size: 50 },
            { path: ".github/workflows/ignored.yaml", type: "blob", sha: "ignored", size: 10 },
            { path: "image.png", type: "blob", sha: "image", size: 10 },
          ],
        });
      }

      const blobSha = url.split("/").at(-1)!;
      return jsonResponse({ encoding: "base64", content: encoded(blobs[blobSha]!) });
    });
    const source = new GitHubWorkspaceSource({
      owner: "example-owner",
      repo: "personal-context-workspace",
      branch: "main",
      accessTokenProvider: { getAccessToken: async () => "test-token" },
      fetchImpl: fetchImpl as typeof fetch,
    });

    const context = new PersonalContext(source);
    const pack = await context.bootstrap({
      task: "检查 Sample Project",
      projectHint: "sample-project",
    });

    expect(pack.workspaceRevision).toBe("github:commit-sha");
    expect(pack.items.map((item) => item.path)).toEqual([
      "profile/RESPONSE_PREFERENCES.md",
      "projects/sample-project/CURRENT_STATE.yaml",
    ]);
    expect(pack.projectState?.content).toContain("in_progress");
    const firstCall = fetchImpl.mock.calls[0] as unknown as [
      string | URL,
      RequestInit,
    ];
    expect(String(firstCall[0])).toContain(
      "/repos/example-owner/personal-context-workspace/commits/main",
    );
    expect(firstCall[1]).toMatchObject({
      headers: { Authorization: "Bearer test-token" },
    });

    const cachedSnapshot = await source.createSnapshot();
    expect(cachedSnapshot.revision).toBe("github:commit-sha");
    expect(fetchImpl).toHaveBeenCalledTimes(6);
  });

  it("strips a configured repository subdirectory before exposing workspace paths", async () => {
    const fetchImpl = vi.fn(async (input: string | URL) => {
      const url = String(input);
      if (url.endsWith("/commits/main")) {
        return jsonResponse({
          sha: "nested-commit",
          commit: {
            committer: { date: "2026-08-05T00:00:00Z" },
            tree: { sha: "nested-tree" },
          },
        });
      }
      if (url.endsWith("/git/trees/nested-tree?recursive=1")) {
        return jsonResponse({
          truncated: false,
          tree: [
            {
              path: "personal-context-workspace/context-map.yaml",
              type: "blob",
              mode: "100644",
              sha: "context",
              size: 10,
            },
            {
              path: "personal-context-workspace/profile/USER.md",
              type: "blob",
              mode: "100644",
              sha: "profile",
              size: 10,
            },
            {
              path: "unrelated.txt",
              type: "blob",
              mode: "100644",
              sha: "ignored",
              size: 10,
            },
          ],
        });
      }
      const blobSha = url.split("/").at(-1)!;
      return jsonResponse({
        encoding: "base64",
        content: encoded(
          blobSha === "context"
            ? "common:\n  always_read: []\nroutes: {}\n"
            : "# User\n",
        ),
      });
    });

    const source = new GitHubWorkspaceSource({
      owner: "example-owner",
      repo: "personal-context-workspace",
      accessTokenProvider: { getAccessToken: async () => "test-token" },
      rootPath: "personal-context-workspace",
      fetchImpl: fetchImpl as typeof fetch,
    });

    const snapshot = await source.createSnapshot();
    expect(snapshot.listTextFiles()).toEqual([
      "context-map.yaml",
      "profile/USER.md",
    ]);
    expect(snapshot.readText("context-map.yaml")).toContain("routes: {}");
    expect(snapshot.readText("profile/USER.md")).toContain("# User");
  });

  it("rejects unsafe repository root paths", () => {
    const options = {
      owner: "example-owner",
      repo: "personal-context-workspace",
      accessTokenProvider: { getAccessToken: async () => "test-token" },
      fetchImpl: vi.fn() as typeof fetch,
    };
    expect(() => new GitHubWorkspaceSource({ ...options, rootPath: "/workspace" })).toThrow(
      "relative directory",
    );
    expect(() => new GitHubWorkspaceSource({ ...options, rootPath: ".private" })).toThrow(
      "relative directory",
    );
  });
});

function jsonResponse(value: unknown): Response {
  return new Response(JSON.stringify(value), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}
