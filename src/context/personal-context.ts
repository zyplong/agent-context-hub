import path from "node:path";
import { createHash } from "node:crypto";

import { parse, stringify } from "yaml";
import { z } from "zod";

import type {
  BootstrapInput,
  CandidateReviewInput,
  CandidateReviewResult,
  CandidateUpdateStatus,
  ContextCloseoutErrorDetails,
  ContextCloseoutInput,
  ContextCloseoutResult,
  ContextCloseoutStatus,
  ContextItem,
  ContextPack,
  ContextRoute,
  ContextRouteErrorDetails,
  ContextRoutesResult,
  QueryInput,
  QueryMatch,
  QueryResult,
  WorkspaceSnapshot,
  WorkspaceSource,
  WorkspaceWriter,
} from "../domain/context.js";

const workspacePathSchema = z.string().min(1).refine(isSafeWorkspacePath, {
  message: "must be a safe workspace-relative path",
});

const contextMapSchema = z.object({
  common: z
    .object({
      always_read: z.array(workspacePathSchema).default([]),
    })
    .default({ always_read: [] }),
  routes: z.record(
    z.string().min(1),
    z.object({
      project_id: z.string().min(1).optional(),
      aliases: z.array(z.string().min(1)).default([]),
      task_aliases: z.array(z.string().min(1)).default([]),
      read: z.array(workspacePathSchema).default([]),
      write: z.array(workspacePathSchema).default([]),
    }),
  ),
});

type ContextMap = z.infer<typeof contextMapSchema>;

const DEFAULT_MAX_CHARS = 12_000;
const COMMON_ROUTE = "common";
const COMMON_ONLY_ALIASES = [
  "common",
  "default",
  "general",
  "personal",
  "profile",
  "个人",
  "通用",
];

export class ContextRouteError extends Error {
  constructor(readonly details: ContextRouteErrorDetails) {
    super(details.code);
    this.name = "ContextRouteError";
  }
}

export class ContextCloseoutError extends Error {
  constructor(readonly details: ContextCloseoutErrorDetails) {
    super(details.code);
    this.name = "ContextCloseoutError";
  }
}

interface PersonalContextOptions {
  writer?: WorkspaceWriter;
  now?: () => Date;
}

export class PersonalContext {
  readonly #writer?: WorkspaceWriter;
  readonly #now: () => Date;

  constructor(
    private readonly source: WorkspaceSource,
    options: PersonalContextOptions = {},
  ) {
    this.#writer = options.writer;
    this.#now = options.now ?? (() => new Date());
  }

  async bootstrap(input: BootstrapInput): Promise<ContextPack> {
    const snapshot = await this.source.createSnapshot();
    const contextMap = readContextMap(snapshot);
    const resolvedRoute = resolveRoute(contextMap, input);
    const paths = unique([
      ...contextMap.common.always_read,
      ...(resolvedRoute.definition?.read ?? []),
    ]);
    const { items, totalChars, truncated, truncatedPaths, omitted } = readWithinBudget(
      snapshot,
      paths,
      input.maxChars ?? DEFAULT_MAX_CHARS,
    );

    return {
      workspaceRevision: snapshot.revision,
      projectId: resolvedRoute.projectId,
      route: resolvedRoute.route,
      items,
      profile: items.filter((item) => item.path.startsWith("profile/")),
      rules: items.filter((item) => item.path.startsWith("rules/")),
      projectState: items.find((item) =>
        item.path.endsWith("/CURRENT_STATE.yaml"),
      ),
      decisions: items.filter((item) =>
        item.path.endsWith("/DECISIONS.md"),
      ),
      nextActions: items.filter((item) =>
        item.path.endsWith("/NEXT_ACTIONS.md"),
      ),
      applicableSkills: items.filter((item) =>
        item.path.startsWith("skills/"),
      ),
      freshness: {
        source: "workspace-snapshot",
        revision: snapshot.revision,
      },
      totalChars,
      truncated,
      truncatedPaths,
      omitted,
    };
  }

  async routes(): Promise<ContextRoutesResult> {
    const snapshot = await this.source.createSnapshot();
    const contextMap = readContextMap(snapshot);

    return {
      workspaceRevision: snapshot.revision,
      commonOnlyAliases: [...COMMON_ONLY_ALIASES],
      routes: routeDescriptors(contextMap),
    };
  }

  async closeout(
    input: ContextCloseoutInput,
    actor = "unknown-agent",
  ): Promise<ContextCloseoutResult> {
    if (!this.#writer) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_UNAVAILABLE",
        message: "This Personal Context server is not configured with a workspace writer.",
      });
    }
    validateCloseoutInput(input);

    const snapshot = await this.source.createSnapshot();
    if (input.baseRevision !== snapshot.revision) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_STALE",
        message: "Context changed since task bootstrap; reload the latest context before synchronizing.",
      });
    }
    const contextMap = readContextMap(snapshot);
    const resolvedRoute = resolveRoute(contextMap, {
      task: input.summary,
      projectHint: input.projectHint,
      routeHint: input.routeHint,
    });
    if (!resolvedRoute.projectId || !resolvedRoute.definition) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN",
        message: "A closeout must resolve to a project-specific route with an explicit write policy.",
      });
    }
    const projectRoute = {
      ...resolvedRoute,
      projectId: resolvedRoute.projectId,
      definition: resolvedRoute.definition,
    };

    const updates = createCloseoutUpdates({
      snapshot,
      route: projectRoute,
      input,
      actor,
      now: this.#now(),
    });
    const result = await this.#writer.commit({
      expectedRevision: snapshot.revision,
      message: `context: close out ${projectRoute.projectId} via ${projectRoute.route}`,
      updates,
    });

    return {
      projectId: projectRoute.projectId,
      route: projectRoute.route,
      previousRevision: snapshot.revision,
      workspaceRevision: result.workspaceRevision,
      commitUrl: result.commitUrl,
      changedPaths: updates.map(({ path: itemPath }) => itemPath),
    };
  }

  async query(input: QueryInput): Promise<QueryResult> {
    const query = input.query.trim();
    if (!query) {
      throw new Error("query must not be empty");
    }

    const maxChars = input.maxChars ?? DEFAULT_MAX_CHARS;
    assertPositiveBudget(maxChars);

    const snapshot = await this.source.createSnapshot();
    const files = snapshot.listTextFiles(input.scopes);
    const matches: QueryMatch[] = [];
    let remaining = maxChars;
    let totalChars = 0;
    let truncated = false;

    for (const file of files) {
      const content = snapshot.readText(file);
      const excerpt = findExcerpt(content, query);
      if (excerpt === undefined) {
        continue;
      }
      if (remaining === 0) {
        truncated = true;
        break;
      }

      const selectedExcerpt = excerpt.slice(0, remaining);
      matches.push({
        path: file,
        excerpt: selectedExcerpt,
        sourceRevision: snapshot.revision,
        evidenceLevel: "Repository-observed",
        updatedAt: snapshot.getMetadata(file).updatedAt,
      });
      totalChars += selectedExcerpt.length;
      remaining -= selectedExcerpt.length;

      if (selectedExcerpt.length < excerpt.length) {
        truncated = true;
        break;
      }
    }

    return {
      workspaceRevision: snapshot.revision,
      matches,
      totalChars,
      truncated,
    };
  }

  async reviewCandidate(
    input: CandidateReviewInput,
    actor = "unknown-agent",
  ): Promise<CandidateReviewResult> {
    if (!this.#writer) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_UNAVAILABLE",
        message: "This Personal Context server is not configured with a workspace writer.",
      });
    }
    validateCandidateReview(input);
    const snapshot = await this.source.createSnapshot();
    if (input.baseRevision !== snapshot.revision) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_STALE",
        message: "Context changed since the candidate was read; reload it before reviewing.",
      });
    }
    const resolvedRoute = resolveRoute(readContextMap(snapshot), {
      task: "review candidate update",
      projectHint: input.projectHint,
      routeHint: input.routeHint,
    });
    if (!resolvedRoute.projectId || !resolvedRoute.definition) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN",
        message: "A candidate review must resolve to a project-specific route with an explicit write policy.",
      });
    }
    const candidatePath = findCandidatePath(resolvedRoute.definition.write, resolvedRoute.route);
    const document = parseYamlObject(snapshot.readText(candidatePath), candidatePath);
    const candidates = parseCandidateRecords(document.proposed_updates, candidatePath);
    const index = candidates.findIndex((candidate) => candidate.id === input.candidateId);
    if (index === -1) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_INVALID_STATE",
        message: `Candidate '${input.candidateId}' was not found in '${candidatePath}'.`,
      });
    }
    const candidate = candidates[index]!;
    if (candidate.status !== "pending_confirmation") {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_INVALID_STATE",
        message: `Candidate '${input.candidateId}' is already ${candidate.status}.`,
      });
    }
    const timestamp = this.#now().toISOString();
    candidates[index] = {
      ...candidate,
      status: input.status,
      reviewed_at: timestamp,
      reviewed_by: actor,
      resolution_note: input.resolutionNote?.trim() || null,
    };
    const updates = [{
      path: candidatePath,
      content: stringify({ ...document, proposed_updates: candidates }),
    }];
    const result = await this.#writer.commit({
      expectedRevision: snapshot.revision,
      message: `context: ${input.status} candidate ${input.candidateId} for ${resolvedRoute.projectId}`,
      updates,
    });
    return {
      projectId: resolvedRoute.projectId,
      route: resolvedRoute.route,
      candidateId: input.candidateId,
      status: input.status,
      previousRevision: snapshot.revision,
      workspaceRevision: result.workspaceRevision,
      commitUrl: result.commitUrl,
      changedPaths: [candidatePath],
    };
  }
}

function readContextMap(snapshot: WorkspaceSnapshot): ContextMap {
  const raw = parse(snapshot.readText("context-map.yaml"));
  const result = contextMapSchema.safeParse(raw);
  if (!result.success) {
    throw new Error(`Invalid context-map.yaml: ${z.prettifyError(result.error)}`);
  }
  return result.data;
}

function readWithinBudget(
  snapshot: WorkspaceSnapshot,
  paths: string[],
  maxChars: number,
): {
  items: ContextItem[];
  totalChars: number;
  truncated: boolean;
  truncatedPaths: string[];
  omitted: ContextPack["omitted"];
} {
  assertPositiveBudget(maxChars);

  const sourceItems = paths.map((itemPath) => ({
    path: itemPath,
    content: snapshot.readText(itemPath),
  }));
  if (maxChars < sourceItems.length) {
    throw new Error(
      `maxChars must be at least ${sourceItems.length} to include every required context file`,
    );
  }
  const allocations = allocateBudget(sourceItems, maxChars);
  const items: ContextItem[] = [];
  let totalChars = 0;
  const truncatedPaths: string[] = [];
  const omitted: ContextPack["omitted"] = [];

  for (const sourceItem of sourceItems) {
    const allocation = allocations.get(sourceItem.path) ?? 0;
    if (allocation === 0 && sourceItem.content.length > 0) {
      omitted.push({ path: sourceItem.path, reason: "budget" });
      continue;
    }

    const selectedContent = sourceItem.content.slice(0, allocation);
    items.push({ path: sourceItem.path, content: selectedContent });
    totalChars += selectedContent.length;

    if (selectedContent.length < sourceItem.content.length) {
      truncatedPaths.push(sourceItem.path);
    }
  }

  return {
    items,
    totalChars,
    truncated: truncatedPaths.length > 0 || omitted.length > 0,
    truncatedPaths,
    omitted,
  };
}

function allocateBudget(
  sourceItems: ContextItem[],
  maxChars: number,
): Map<string, number> {
  const allocations = new Map<string, number>();
  if (sourceItems.length === 0) {
    return allocations;
  }

  const guaranteedPerItem = Math.floor(maxChars / sourceItems.length);
  let remaining = maxChars;
  for (const sourceItem of sourceItems) {
    const allocation = Math.min(sourceItem.content.length, guaranteedPerItem);
    allocations.set(sourceItem.path, allocation);
    remaining -= allocation;
  }

  for (const sourceItem of [...sourceItems].sort(compareBudgetPriority)) {
    if (remaining === 0) {
      break;
    }
    const allocated = allocations.get(sourceItem.path) ?? 0;
    const additional = Math.min(
      sourceItem.content.length - allocated,
      remaining,
    );
    allocations.set(sourceItem.path, allocated + additional);
    remaining -= additional;
  }

  return allocations;
}

function compareBudgetPriority(left: ContextItem, right: ContextItem): number {
  return budgetPriority(left.path) - budgetPriority(right.path);
}

function budgetPriority(itemPath: string): number {
  if (itemPath.endsWith("/CURRENT_STATE.yaml")) {
    return 0;
  }
  if (itemPath.startsWith("rules/")) {
    return 1;
  }
  if (itemPath.startsWith("skills/")) {
    return 2;
  }
  if (itemPath.startsWith("profile/")) {
    return 3;
  }
  if (itemPath.endsWith("/NEXT_ACTIONS.md")) {
    return 4;
  }
  return 5;
}

function resolveRoute(
  contextMap: ContextMap,
  input: BootstrapInput,
): ResolvedRoute {
  const descriptors = routeDescriptors(contextMap);
  const availableRoutes = descriptors.map(({ route }) => route);

  if (input.routeHint) {
    const routeHint = normalizeIdentifier(input.routeHint);
    const exactRoutes = descriptors.filter(
      ({ route }) => normalizeIdentifier(route) === routeHint,
    );
    if (exactRoutes.length === 1) {
      return resolved(exactRoutes[0]!, contextMap);
    }
    if (exactRoutes.length > 1) {
      throw new ContextRouteError({
        code: "CONTEXT_ROUTE_AMBIGUOUS",
        routeHint: input.routeHint,
        availableRoutes,
        candidates: exactRoutes.map(({ route }) => route),
        suggestions: [
          "Rename one of the colliding route names in context-map.yaml.",
          "Call context_routes to inspect the configured route names.",
        ],
      });
    }
    throw unresolvedRouteError({
      routeHint: input.routeHint,
      availableRoutes,
      suggestions: routeSuggestions(descriptors, input.routeHint),
    });
  }

  if (!input.projectHint || isCommonOnlyHint(input.projectHint)) {
    return { route: COMMON_ROUTE };
  }

  const projectHint = normalizeIdentifier(input.projectHint);
  const canonicalCandidates = descriptors.filter(
    ({ projectId }) => normalizeIdentifier(projectId ?? "") === projectHint,
  );
  const candidates =
    canonicalCandidates.length > 0
      ? canonicalCandidates
      : descriptors.filter((descriptor) =>
          descriptor.aliases.some(
            (alias) => normalizeIdentifier(alias) === projectHint,
          ),
        );
  if (candidates.length === 0) {
    throw unresolvedRouteError({
      projectHint: input.projectHint,
      availableRoutes,
      suggestions: routeSuggestions(descriptors, input.projectHint),
    });
  }
  if (candidates.length === 1) {
    return resolved(candidates[0]!, contextMap);
  }

  const taskCandidates = candidates.filter((candidate) =>
    candidate.taskAliases.some((alias) => taskMatchesAlias(input.task, alias)),
  );
  if (taskCandidates.length === 1) {
    return resolved(taskCandidates[0]!, contextMap);
  }

  throw new ContextRouteError({
    code: "CONTEXT_ROUTE_AMBIGUOUS",
    projectHint: input.projectHint,
    availableRoutes,
    candidates: candidates.map(({ route }) => route),
    suggestions: [
      "Provide route_hint with one of the candidate route names.",
      "Add a task phrase that matches exactly one configured task_alias.",
      "Call context_routes to inspect each route and its task aliases.",
    ],
  });
}

interface ResolvedRoute {
  route: string;
  projectId?: string;
  definition?: ContextMap["routes"][string];
}

function resolved(
  descriptor: ContextRoute,
  contextMap: ContextMap,
): ResolvedRoute {
  return {
    route: descriptor.route,
    projectId: descriptor.projectId,
    definition: contextMap.routes[descriptor.route],
  };
}

function routeDescriptors(contextMap: ContextMap): ContextRoute[] {
  return Object.entries(contextMap.routes).map(([route, definition]) => ({
    route,
    projectId: definition.project_id ?? inferProjectId(definition.read),
    aliases: definition.aliases,
    taskAliases: definition.task_aliases,
    read: definition.read,
  }));
}

interface CloseoutUpdateOptions {
  snapshot: WorkspaceSnapshot;
  route: ResolvedRoute & { projectId: string; definition: ContextMap["routes"][string] };
  input: ContextCloseoutInput;
  actor: string;
  now: Date;
}

function createCloseoutUpdates({
  snapshot,
  route,
  input,
  actor,
  now,
}: CloseoutUpdateOptions) {
  const statePath = route.definition.write.find((itemPath) =>
    itemPath.endsWith("/CURRENT_STATE.yaml"),
  );
  if (!statePath) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN",
      message: `Route '${route.route}' does not allow writing a CURRENT_STATE.yaml file.`,
    });
  }

  const state = parseYamlObject(snapshot.readText(statePath), statePath);
  validateStatusTransition(state.status, input.status);
  const timestamp = now.toISOString();
  const updates = [
    {
      path: statePath,
      content: stringify({
        ...state,
        status: input.status,
        last_sync: {
          summary: input.summary.trim(),
          evidence: input.evidence.map((item) => item.trim()),
          updated_at: timestamp,
          updated_by: actor,
          source_revision: snapshot.revision,
          route: route.route,
        },
      }),
    },
  ];

  if (input.nextActions.length > 0) {
    const nextActionsPath = route.definition.write.find((itemPath) =>
      itemPath.endsWith("/NEXT_ACTIONS.md"),
    );
    if (!nextActionsPath) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN",
        message: `Route '${route.route}' does not allow writing NEXT_ACTIONS.md.`,
      });
    }
    updates.push({
      path: nextActionsPath,
      content: mergeNextActions(
        snapshot.readText(nextActionsPath),
        input.nextActions,
      ),
    });
  }

  if ((input.proposedUpdates?.length ?? 0) > 0) {
    const candidatePath = findCandidatePath(route.definition.write, route.route);
    const candidates = parseYamlObject(
      snapshot.readText(candidatePath),
      candidatePath,
    );
    const existing = parseCandidateRecords(candidates.proposed_updates, candidatePath);
    const pendingHashes = new Set(
      existing
        .filter((candidate) => candidate.status === "pending_confirmation")
        .map((candidate) => candidate.content_hash),
    );
    const additions: CandidateRecord[] = [];
    for (const proposedUpdate of input.proposedUpdates ?? []) {
      const item = proposedUpdate.trim();
      const contentHash = candidateContentHash(item);
      if (pendingHashes.has(contentHash)) {
        continue;
      }
      pendingHashes.add(contentHash);
      additions.push(createCandidateRecord(item, timestamp, actor, snapshot.revision));
    }
    updates.push({
      path: candidatePath,
      content: stringify({
        ...candidates,
        proposed_updates: [...existing, ...additions],
      }),
    });
  }

  return updates;
}

interface CandidateRecord {
  id: string;
  content_hash: string;
  item: string;
  reason: string;
  status: CandidateUpdateStatus;
  observed_at: string;
  observed_by: string;
  source_revision: string;
  reviewed_at?: string | null;
  reviewed_by?: string | null;
  resolution_note?: string | null;
}

function findCandidatePath(writePaths: string[], route: string): string {
  const candidatePath = writePaths.find((itemPath) =>
    itemPath.endsWith("/CANDIDATE_UPDATES.yaml"),
  );
  if (!candidatePath) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN",
      message: `Route '${route}' does not allow writing CANDIDATE_UPDATES.yaml.`,
    });
  }
  return candidatePath;
}

function parseCandidateRecords(value: unknown, itemPath: string): CandidateRecord[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: `Expected '${itemPath}' proposed_updates to be a YAML array.`,
    });
  }
  return value.map((candidate, index) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_INVALID_STATE",
        message: `Candidate ${index + 1} in '${itemPath}' must be an object.`,
      });
    }
    const record = candidate as Record<string, unknown>;
    const status = record.status;
    if (
      typeof record.id !== "string" ||
      typeof record.content_hash !== "string" ||
      typeof record.item !== "string" ||
      typeof record.reason !== "string" ||
      typeof status !== "string" ||
      !isCandidateStatus(status) ||
      typeof record.observed_at !== "string" ||
      typeof record.observed_by !== "string" ||
      typeof record.source_revision !== "string"
    ) {
      throw new ContextCloseoutError({
        code: "CONTEXT_CLOSEOUT_INVALID_STATE",
        message: `Candidate ${index + 1} in '${itemPath}' has an invalid lifecycle record.`,
      });
    }
    return record as unknown as CandidateRecord;
  });
}

function createCandidateRecord(
  item: string,
  timestamp: string,
  actor: string,
  revision: string,
): CandidateRecord {
  const contentHash = candidateContentHash(item);
  return {
    id: `candidate-${contentHash.slice(0, 16)}`,
    content_hash: contentHash,
    item,
    reason: "Reported during task closeout; requires user confirmation.",
    status: "pending_confirmation",
    observed_at: timestamp,
    observed_by: actor,
    source_revision: revision,
    reviewed_at: null,
    reviewed_by: null,
    resolution_note: null,
  };
}

function candidateContentHash(item: string): string {
  return createHash("sha256").update(item.trim()).digest("hex");
}

function isCandidateStatus(value: string): value is CandidateUpdateStatus {
  return ["pending_confirmation", "accepted", "rejected", "superseded"].includes(value);
}

function parseYamlObject(content: string, itemPath: string): Record<string, unknown> {
  const parsed = parse(content);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: `Expected '${itemPath}' to contain a YAML object.`,
    });
  }
  return parsed as Record<string, unknown>;
}

function mergeNextActions(existing: string, nextActions: string[]): string {
  const existingLines = new Set(
    existing
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("- ")),
  );
  const additions = nextActions
    .map((item) => `- ${item.trim()}`)
    .filter((item) => !existingLines.has(item));
  if (additions.length === 0) {
    return existing.endsWith("\n") ? existing : `${existing}\n`;
  }
  return `${existing.trimEnd()}\n\n${additions.join("\n")}\n`;
}

function validateCloseoutInput(input: ContextCloseoutInput): void {
  if (!input.projectHint.trim() || !input.summary.trim()) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: "projectHint and summary must not be empty.",
    });
  }
  if (!input.baseRevision.trim()) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: "baseRevision must not be empty.",
    });
  }
  if (!CLOSEOUT_STATUSES.has(input.status)) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: `Unsupported closeout status: ${input.status}`,
    });
  }
  if (requiresEvidence(input.status) && input.evidence.length === 0) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_EVIDENCE_REQUIRED",
      message: `Status '${input.status}' requires at least one evidence item.`,
    });
  }
  if (
    containsCredential([
      input.summary,
      ...input.evidence,
      ...input.nextActions,
      ...(input.proposedUpdates ?? []),
    ])
  ) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: "Closeout content appears to contain a credential and cannot be synchronized.",
    });
  }
}

function validateCandidateReview(input: CandidateReviewInput): void {
  if (!input.projectHint.trim() || !input.baseRevision.trim() || !input.candidateId.trim()) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: "projectHint, baseRevision, and candidateId must not be empty.",
    });
  }
  if (!isCandidateStatus(input.status)) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: "Candidate review status must be accepted, rejected, or superseded.",
    });
  }
  if (input.resolutionNote && containsCredential([input.resolutionNote])) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: "Candidate review content appears to contain a credential and cannot be synchronized.",
    });
  }
}

function validateStatusTransition(
  currentStatus: unknown,
  nextStatus: ContextCloseoutStatus,
): void {
  if (
    (currentStatus === "completed" || currentStatus === "deprecated") &&
    currentStatus !== nextStatus
  ) {
    throw new ContextCloseoutError({
      code: "CONTEXT_CLOSEOUT_INVALID_STATE",
      message: `Cannot change terminal status '${currentStatus}' through context_closeout.`,
    });
  }
}

const CLOSEOUT_STATUSES = new Set<ContextCloseoutStatus>([
  "planned",
  "in_progress",
  "implemented",
  "tested_unit",
  "tested_mock",
  "tested_live",
  "blocked",
  "completed",
  "deprecated",
]);

function requiresEvidence(status: ContextCloseoutStatus): boolean {
  return ["tested_unit", "tested_mock", "tested_live", "completed"].includes(status);
}

function containsCredential(values: string[]): boolean {
  return values.some((value) =>
    /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:github_pat_|gh[pous]_)[A-Za-z0-9_]{8,}|\bsk-[A-Za-z0-9_-]{16,}/.test(
      value,
    ),
  );
}

function inferProjectId(paths: string[]): string | undefined {
  const projectIds = new Set(
    paths.flatMap((itemPath) => {
      const match = /^projects\/([^/]+)\//.exec(itemPath);
      return match?.[1] ? [match[1]] : [];
    }),
  );
  return projectIds.size === 1 ? [...projectIds][0] : undefined;
}

function taskMatchesAlias(task: string, alias: string): boolean {
  const normalizedTask = normalizeIdentifier(task);
  const normalizedAlias = normalizeIdentifier(alias);
  if (!normalizedAlias) {
    return false;
  }
  if (/\p{Script=Han}/u.test(normalizedAlias)) {
    return normalizedTask.includes(normalizedAlias);
  }
  return (`_${normalizedTask}_`).includes(`_${normalizedAlias}_`);
}

function isCommonOnlyHint(projectHint: string): boolean {
  const normalizedHint = normalizeIdentifier(projectHint);
  return COMMON_ONLY_ALIASES.some(
    (alias) => normalizeIdentifier(alias) === normalizedHint,
  );
}

function unresolvedRouteError(
  details: Omit<ContextRouteErrorDetails, "code">,
): ContextRouteError {
  return new ContextRouteError({
    ...details,
    code: "CONTEXT_ROUTE_UNRESOLVED",
  });
}

function routeSuggestions(
  descriptors: ContextRoute[],
  hint: string,
): string[] {
  const normalizedHint = normalizeIdentifier(hint);
  const related = descriptors
    .filter((descriptor) =>
      [descriptor.route, descriptor.projectId, ...descriptor.aliases]
        .filter((value): value is string => Boolean(value))
        .some((value) => normalizeIdentifier(value).includes(normalizedHint)),
    )
    .map(({ route }) => route);

  return [
    ...(related.length > 0
      ? [`Try route_hint with: ${related.join(", ")}.`]
      : []),
    "Call context_routes to inspect available projects, routes, and aliases.",
    "Omit project_hint, or use 'personal', to load common personal context only.",
  ];
}

function findExcerpt(content: string, query: string): string | undefined {
  const normalizedContent = content.toLocaleLowerCase();
  const candidates = buildSearchCandidates(query);
  let bestMatch: { index: number; text: string } | undefined;

  for (const candidate of candidates) {
    const index = normalizedContent.indexOf(candidate);
    if (index === -1) {
      continue;
    }
    if (!bestMatch || candidate.length > bestMatch.text.length) {
      bestMatch = { index, text: candidate };
    }
  }

  if (!bestMatch) {
    return undefined;
  }

  const radius = 240;
  const start = Math.max(0, bestMatch.index - radius);
  const end = Math.min(
    content.length,
    bestMatch.index + bestMatch.text.length + radius,
  );
  return content.slice(start, end).trim();
}

function buildSearchCandidates(query: string): string[] {
  const normalizedQuery = query.toLocaleLowerCase();
  const candidates = new Set<string>([normalizedQuery]);

  for (const word of normalizedQuery.match(/[a-z0-9_-]{2,}/g) ?? []) {
    candidates.add(word);
  }

  for (const run of normalizedQuery.match(/[\p{Script=Han}]+/gu) ?? []) {
    const maxLength = Math.min(run.length, 12);
    for (let length = maxLength; length >= 3; length -= 1) {
      for (let start = 0; start + length <= run.length; start += 1) {
        candidates.add(run.slice(start, start + length));
      }
    }
  }

  return [...candidates];
}

function assertPositiveBudget(maxChars: number): void {
  if (!Number.isInteger(maxChars) || maxChars <= 0) {
    throw new Error("maxChars must be a positive integer");
  }
}

function isSafeWorkspacePath(value: string): boolean {
  const normalized = value.replaceAll("\\", "/");
  return (
    !path.isAbsolute(value) &&
    normalized !== ".." &&
    !normalized.startsWith("../") &&
    !normalized.includes("/../")
  );
}

function normalizeIdentifier(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\p{Script=Han}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
