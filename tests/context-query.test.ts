import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { PersonalContext } from "../src/context/personal-context.js";
import { FileSystemWorkspaceSource } from "../src/adapters/filesystem-workspace-source.js";

const fixtureRoot = fileURLToPath(
  new URL("./fixtures/workspace", import.meta.url),
);

describe("context_query", () => {
  it("returns traceable matches without searching outside the requested scopes", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const result = await context.query({
      query: "用户对真实环境验证有什么要求？",
      scopes: ["rules", "projects/sample-project"],
      maxChars: 2_000,
    });

    expect(result.workspaceRevision).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(result.matches).toHaveLength(1);
    expect(result.matches[0]).toMatchObject({
      path: "rules/EVIDENCE_POLICY.md",
      sourceRevision: result.workspaceRevision,
      evidenceLevel: "Repository-observed",
    });
    expect(result.matches[0]?.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(result.matches[0]?.excerpt).toContain("真实环境验证");
    expect(result.matches.map((match) => match.path)).not.toContain(
      "projects/job-search/CURRENT_STATE.yaml",
    );
    expect(result.truncated).toBe(false);
  });
});
