import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { PersonalContext } from "../src/context/personal-context.js";
import { FileSystemWorkspaceSource } from "../src/adapters/filesystem-workspace-source.js";

const fixtureRoot = fileURLToPath(
  new URL("./fixtures/workspace", import.meta.url),
);

describe("context_bootstrap", () => {
  it("loads only the routed minimum context and returns its source revision", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "检查 Sample Project 的真实主链路并修改代码",
      projectHint: "sample-project",
      maxChars: 12_000,
    });

    expect(pack.projectId).toBe("sample-project");
    expect(pack.route).toBe("sample_project_code");
    expect(pack.workspaceRevision).toMatch(/^sha256:[a-f0-9]{64}$/);
    expect(pack.items.map((item) => item.path)).toEqual([
      "profile/RESPONSE_PREFERENCES.md",
      "rules/EVIDENCE_POLICY.md",
      "projects/sample-project/CURRENT_STATE.yaml",
      "projects/sample-project/NEXT_ACTIONS.md",
      "skills/project-handoff/SKILL.md",
    ]);
    expect(pack.items.map((item) => item.path)).not.toContain(
      "projects/job-search/CURRENT_STATE.yaml",
    );
    expect(pack.profile.map((item) => item.path)).toEqual([
      "profile/RESPONSE_PREFERENCES.md",
    ]);
    expect(pack.projectState?.path).toBe(
      "projects/sample-project/CURRENT_STATE.yaml",
    );
    expect(pack.applicableSkills.map((item) => item.path)).toEqual([
      "skills/project-handoff/SKILL.md",
    ]);
    expect(pack.freshness.revision).toBe(pack.workspaceRevision);
    expect(pack.totalChars).toBeGreaterThan(0);
    expect(pack.truncated).toBe(false);
  });

  it("returns common personal context when no project is supplied", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "了解用户身份和偏好",
    });

    expect(pack.route).toBe("common");
    expect(pack.projectId).toBeUndefined();
    expect(pack.items.map((item) => item.path)).toEqual([
      "profile/RESPONSE_PREFERENCES.md",
      "rules/EVIDENCE_POLICY.md",
    ]);
  });

  it.each(["default", "personal", "个人", "通用"]) (
    "treats the generic project hint '%s' as common-only context",
    async (projectHint) => {
      const context = new PersonalContext(
        new FileSystemWorkspaceSource(fixtureRoot),
      );

      const pack = await context.bootstrap({
        task: "了解用户身份和偏好",
        projectHint,
      });

      expect(pack.route).toBe("common");
      expect(pack.projectId).toBeUndefined();
    },
  );

  it("resolves a Chinese project alias and task alias to a canonical route", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "请帮我修复当前项目中的代码",
      projectHint: "示例项目",
    });

    expect(pack.route).toBe("sample_project_code");
    expect(pack.projectId).toBe("sample-project");
  });

  it("uses an explicit route hint before project and task matching", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "请帮我修复当前项目中的代码",
      projectHint: "示例项目",
      routeHint: "sample_project_review",
    });

    expect(pack.route).toBe("sample_project_review");
    expect(pack.projectId).toBe("sample-project");
  });

  it("gives an exact canonical project ID precedence over another route alias", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "请帮我修复当前项目中的代码",
      projectHint: " sample-project ",
    });

    expect(pack.route).toBe("sample_project_code");
    expect(pack.projectId).toBe("sample-project");
  });

  it("does not treat an internal route name as a project hint", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    await expect(
      context.bootstrap({
        task: "修改代码",
        projectHint: "sample_project_code",
      }),
    ).rejects.toMatchObject({
      details: { code: "CONTEXT_ROUTE_UNRESOLVED" },
    });
  });

  it("uses an English multi-word task alias to disambiguate routes", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "Please update resume before tomorrow.",
      projectHint: "job-search",
    });

    expect(pack.route).toBe("job_search");
  });

  it("returns an ambiguity error for route hints that collide after normalization", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    await expect(
      context.bootstrap({
        task: "anything",
        routeHint: "collision-route",
      }),
    ).rejects.toMatchObject({
      details: {
        code: "CONTEXT_ROUTE_AMBIGUOUS",
        routeHint: "collision-route",
        candidates: ["collision-route", "collision_route"],
      },
    });
  });

  it("returns a structured ambiguity error instead of choosing the first route", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    await expect(
      context.bootstrap({
        task: "请帮我处理 Sample Project",
        projectHint: "sample-project",
      }),
    ).rejects.toMatchObject({
      name: "ContextRouteError",
      details: {
        code: "CONTEXT_ROUTE_AMBIGUOUS",
        projectHint: "sample-project",
        candidates: ["sample_project_code", "sample_project_review"],
      },
    });
  });

  it("guarantees a budget slice for every required item and reports truncation", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const pack = await context.bootstrap({
      task: "检查 Sample Project 的真实主链路",
      projectHint: "sample-project",
      routeHint: "sample_project_code",
      maxChars: 100,
    });

    expect(pack.totalChars).toBeLessThanOrEqual(100);
    expect(pack.truncated).toBe(true);
    expect(pack.items.map((item) => item.path)).toEqual([
      "profile/RESPONSE_PREFERENCES.md",
      "rules/EVIDENCE_POLICY.md",
      "projects/sample-project/CURRENT_STATE.yaml",
      "projects/sample-project/NEXT_ACTIONS.md",
      "skills/project-handoff/SKILL.md",
    ]);
    expect(pack.projectState?.content.length).toBeGreaterThan(0);
    expect(pack.truncatedPaths.length).toBeGreaterThan(0);
  });

  it("rejects a budget too small to include every required file", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    await expect(
      context.bootstrap({
        task: "修改代码",
        projectHint: "sample-project",
        routeHint: "sample_project_code",
        maxChars: 4,
      }),
    ).rejects.toThrow("maxChars must be at least 5");
  });

  it("lists routes with canonical project identifiers and aliases", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot),
    );

    const routes = await context.routes();
    expect(routes.routes).toContainEqual(
      expect.objectContaining({
        route: "sample_project_code",
        projectId: "sample-project",
        aliases: expect.arrayContaining(["示例项目"]),
      }),
    );
  });

  it("rejects a context map whose read entries are not path arrays", async () => {
    const invalidRoot = fileURLToPath(
      new URL("./fixtures/invalid-workspace", import.meta.url),
    );
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(invalidRoot),
    );

    await expect(
      context.bootstrap({ task: "anything", projectHint: "broken" }),
    ).rejects.toThrow("Invalid context-map.yaml");
  });

  it("rejects a workspace that exceeds the configured scan limit", async () => {
    const context = new PersonalContext(
      new FileSystemWorkspaceSource(fixtureRoot, { maxFiles: 1 }),
    );

    await expect(
      context.bootstrap({
        task: "检查 Sample Project",
        projectHint: "sample-project",
      }),
    ).rejects.toThrow("limit is 1");
  });
});
