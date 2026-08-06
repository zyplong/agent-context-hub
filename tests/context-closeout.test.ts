import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { FileSystemWorkspaceSource } from "../src/adapters/filesystem-workspace-source.js";
import { PersonalContext } from "../src/context/personal-context.js";
import type {
  WorkspaceSource,
  WorkspaceWriteRequest,
} from "../src/domain/context.js";

const fixtureRoot = fileURLToPath(
  new URL("./fixtures/workspace", import.meta.url),
);

describe("context_closeout", () => {
  it("writes a compact, evidence-backed project handoff at the revision it read", async () => {
    const writes: WorkspaceWriteRequest[] = [];
    const baseRevision = await fixtureRevision();
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
      {
        writer: {
          commit: async (request) => {
            writes.push(request);
            return { workspaceRevision: "github:closeout-commit" };
          },
        },
        now: () => new Date("2026-08-06T01:00:00Z"),
      },
    );

    const result = await context.closeout(
      {
        projectHint: "示例项目",
        routeHint: "sample_project_code",
        baseRevision,
        summary: "修复上下文路由歧义，并完成完整测试。",
        status: "tested_unit",
        evidence: ["npm test: 28 passed", "npm run build: passed"],
        nextActions: ["在 Hermes 上验证 context_routes"],
        proposedUpdates: ["可能需要增加远程设备测试。"],
      },
      "hermes-home",
    );

    expect(result).toMatchObject({
      projectId: "sample-project",
      route: "sample_project_code",
      previousRevision: expect.stringMatching(/^sha256:/),
      workspaceRevision: "github:closeout-commit",
      changedPaths: [
        "projects/sample-project/CURRENT_STATE.yaml",
        "projects/sample-project/NEXT_ACTIONS.md",
        "projects/sample-project/CANDIDATE_UPDATES.yaml",
      ],
    });
    expect(writes).toHaveLength(1);
    expect(writes[0]).toMatchObject({
      expectedRevision: result.previousRevision,
      updates: expect.arrayContaining([
        expect.objectContaining({
          path: "projects/sample-project/CURRENT_STATE.yaml",
          content: expect.stringContaining("修复上下文路由歧义"),
        }),
        expect.objectContaining({
          path: "projects/sample-project/NEXT_ACTIONS.md",
          content: expect.stringContaining("- 在 Hermes 上验证 context_routes"),
        }),
        expect.objectContaining({
          path: "projects/sample-project/CANDIDATE_UPDATES.yaml",
          content: expect.stringContaining("可能需要增加远程设备测试"),
        }),
      ]),
    });
    expect(writes[0]!.updates[0]!.content).toContain("updated_by: hermes-home");
    expect(writes[0]!.updates[0]!.content).toContain("2026-08-06T01:00:00.000Z");
  });

  it("rejects closeout without the evidence required for a verified status", async () => {
    const baseRevision = await fixtureRevision();
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
      { writer: { commit: async () => ({ workspaceRevision: "github:unused" }) } },
    );

    await expect(
      context.closeout({
        projectHint: "sample-project",
        routeHint: "sample_project_code",
        baseRevision,
        summary: "声称已经完成真实环境验证。",
        status: "tested_live",
        evidence: [],
        nextActions: [],
      }),
    ).rejects.toMatchObject({
      details: { code: "CONTEXT_CLOSEOUT_EVIDENCE_REQUIRED" },
    });
  });

  it("rejects routes that do not explicitly allow state writes", async () => {
    const baseRevision = await fixtureRevision();
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
      { writer: { commit: async () => ({ workspaceRevision: "github:unused" }) } },
    );

    await expect(
      context.closeout({
        projectHint: "job-search",
        baseRevision,
        summary: "完成简历修改。",
        status: "implemented",
        evidence: [],
        nextActions: [],
      }),
    ).rejects.toMatchObject({
      details: { code: "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN" },
    });
  });

  it("refuses to synchronize content that looks like a credential", async () => {
    const baseRevision = await fixtureRevision();
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
      { writer: { commit: async () => ({ workspaceRevision: "github:unused" }) } },
    );

    await expect(
      context.closeout({
        projectHint: "sample-project",
        routeHint: "sample_project_code",
        baseRevision,
        summary: `测试时使用了 ghp_${"1234567890abcdef"}。`,
        status: "implemented",
        evidence: [],
        nextActions: [],
      }),
    ).rejects.toMatchObject({
      details: { code: "CONTEXT_CLOSEOUT_INVALID_STATE" },
    });
  });

  it("rejects a handoff when its bootstrap revision is stale", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
      { writer: { commit: async () => ({ workspaceRevision: "github:unused" }) } },
    );

    await expect(
      context.closeout({
        projectHint: "sample-project",
        routeHint: "sample_project_code",
        baseRevision: "sha256:stale",
        summary: "基于旧状态完成任务。",
        status: "implemented",
        evidence: [],
        nextActions: [],
      }),
    ).rejects.toMatchObject({
      details: { code: "CONTEXT_CLOSEOUT_STALE" },
    });
  });

  it("does not reopen a completed project through an automatic closeout", async () => {
    const source = completedWorkspaceSource();
    const baseRevision = await source.createSnapshot().then(
      (snapshot) => snapshot.revision,
    );
    const context = new PersonalContext(source, {
      writer: { commit: async () => ({ workspaceRevision: "github:unused" }) },
    });

    await expect(
      context.closeout({
        projectHint: "sample-project",
        routeHint: "sample_project_code",
        baseRevision,
        summary: "尝试重新开始已完成项目。",
        status: "in_progress",
        evidence: [],
        nextActions: [],
      }),
    ).rejects.toMatchObject({
      details: { code: "CONTEXT_CLOSEOUT_INVALID_STATE" },
    });
  });

  it("deduplicates matching pending candidate updates by content hash", async () => {
    const writes: WorkspaceWriteRequest[] = [];
    const baseRevision = await fixtureRevision();
    const context = new PersonalContext(new FileSystemWorkspaceSource(fixtureRoot), {
      writer: {
        commit: async (request) => {
          writes.push(request);
          return { workspaceRevision: "github:deduplicated" };
        },
      },
      now: () => new Date("2026-08-06T02:00:00Z"),
    });

    await context.closeout({
      projectHint: "sample-project",
      routeHint: "sample_project_code",
      baseRevision,
      summary: "记录一个待确认更新。",
      status: "in_progress",
      evidence: [],
      nextActions: [],
      proposedUpdates: ["在第二台设备验证同步。", "在第二台设备验证同步。"],
    });

    const candidateWrite = writes[0]!.updates.find((update) =>
      update.path.endsWith("CANDIDATE_UPDATES.yaml"),
    );
    expect(candidateWrite?.content).toContain("content_hash:");
    expect(candidateWrite?.content.match(/candidate-/g)).toHaveLength(1);
  });

  it.each(["accepted", "rejected", "superseded"] as const)(
    "records a %s candidate review without changing formal project state",
    async (status) => {
      const writes: WorkspaceWriteRequest[] = [];
      const source = candidateWorkspaceSource();
      const baseRevision = await source.createSnapshot().then((snapshot) => snapshot.revision);
      const context = new PersonalContext(source, {
        writer: {
          commit: async (request) => {
            writes.push(request);
            return { workspaceRevision: `github:${status}` };
          },
        },
        now: () => new Date("2026-08-06T03:00:00Z"),
      });

      const result = await context.reviewCandidate({
        projectHint: "sample-project",
        routeHint: "sample_project_code",
        baseRevision,
        candidateId: "candidate-test-update",
        status,
        resolutionNote: "用户已复核。",
      }, "human-reviewer");

      expect(result).toMatchObject({ status, changedPaths: ["projects/sample-project/CANDIDATE_UPDATES.yaml"] });
      expect(writes).toHaveLength(1);
      expect(writes[0]!.updates).toHaveLength(1);
      expect(writes[0]!.updates[0]!.content).toContain(`status: ${status}`);
      expect(writes[0]!.updates[0]!.content).toContain("reviewed_by: human-reviewer");
    },
  );
});

async function fixtureRevision(): Promise<string> {
  return new FileSystemWorkspaceSource(fixtureRoot).createSnapshot().then(
    (snapshot) => snapshot.revision,
  );
}

function completedWorkspaceSource(): WorkspaceSource {
  const source = new FileSystemWorkspaceSource(fixtureRoot);
  return {
    async createSnapshot() {
      const snapshot = await source.createSnapshot();
      return {
        revision: snapshot.revision,
        readText(itemPath: string) {
          const content = snapshot.readText(itemPath);
          return itemPath === "projects/sample-project/CURRENT_STATE.yaml"
            ? content.replace("status: in_progress", "status: completed")
            : content;
        },
        getMetadata: snapshot.getMetadata.bind(snapshot),
        listTextFiles: snapshot.listTextFiles.bind(snapshot),
      };
    },
  };
}

function candidateWorkspaceSource(): WorkspaceSource {
  const source = new FileSystemWorkspaceSource(fixtureRoot);
  return {
    async createSnapshot() {
      const snapshot = await source.createSnapshot();
      return {
        revision: snapshot.revision,
        readText(itemPath: string) {
          if (itemPath === "projects/sample-project/CANDIDATE_UPDATES.yaml") {
            return `schema_version: 1
proposed_updates:
  - id: candidate-test-update
    content_hash: test-hash
    item: Test update
    reason: Requires confirmation
    status: pending_confirmation
    observed_at: "2026-08-06T00:00:00.000Z"
    observed_by: test-agent
    source_revision: ${snapshot.revision}
    reviewed_at: null
    reviewed_by: null
    resolution_note: null
`;
          }
          return snapshot.readText(itemPath);
        },
        getMetadata: snapshot.getMetadata.bind(snapshot),
        listTextFiles: snapshot.listTextFiles.bind(snapshot),
      };
    },
  };
}
