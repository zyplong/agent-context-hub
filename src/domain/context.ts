export interface BootstrapInput {
  task: string;
  projectHint?: string;
  routeHint?: string;
  maxChars?: number;
}

export interface ContextItem {
  path: string;
  content: string;
}

export interface ContextPack {
  workspaceRevision: string;
  projectId?: string;
  route: string;
  items: ContextItem[];
  profile: ContextItem[];
  rules: ContextItem[];
  projectState?: ContextItem;
  decisions: ContextItem[];
  nextActions: ContextItem[];
  applicableSkills: ContextItem[];
  freshness: {
    source: "workspace-snapshot";
    revision: string;
  };
  totalChars: number;
  truncated: boolean;
  truncatedPaths: string[];
  omitted: ContextOmission[];
}

export interface ContextOmission {
  path: string;
  reason: "budget";
}

export interface ContextRoute {
  route: string;
  projectId?: string;
  aliases: string[];
  taskAliases: string[];
  read: string[];
}

export interface ContextRoutesResult {
  workspaceRevision: string;
  commonOnlyAliases: string[];
  routes: ContextRoute[];
}

export type ContextRouteErrorCode =
  | "CONTEXT_ROUTE_UNRESOLVED"
  | "CONTEXT_ROUTE_AMBIGUOUS";

export interface ContextRouteErrorDetails {
  code: ContextRouteErrorCode;
  projectHint?: string;
  routeHint?: string;
  availableRoutes: string[];
  candidates?: string[];
  suggestions: string[];
}

export type ContextCloseoutStatus =
  | "planned"
  | "in_progress"
  | "implemented"
  | "tested_unit"
  | "tested_mock"
  | "tested_live"
  | "blocked"
  | "completed"
  | "deprecated";

export interface ContextCloseoutInput {
  projectHint: string;
  routeHint?: string;
  baseRevision: string;
  summary: string;
  status: ContextCloseoutStatus;
  evidence: string[];
  nextActions: string[];
  proposedUpdates?: string[];
}

export interface ContextCloseoutResult {
  projectId: string;
  route: string;
  previousRevision: string;
  workspaceRevision: string;
  commitUrl?: string;
  changedPaths: string[];
}

export type CandidateUpdateStatus =
  | "pending_confirmation"
  | "accepted"
  | "rejected"
  | "superseded";

export interface CandidateReviewInput {
  projectHint: string;
  routeHint?: string;
  baseRevision: string;
  candidateId: string;
  status: Exclude<CandidateUpdateStatus, "pending_confirmation">;
  resolutionNote?: string;
}

export interface CandidateReviewResult {
  projectId: string;
  route: string;
  candidateId: string;
  status: Exclude<CandidateUpdateStatus, "pending_confirmation">;
  previousRevision: string;
  workspaceRevision: string;
  commitUrl?: string;
  changedPaths: string[];
}

export interface WorkspaceWrite {
  path: string;
  content: string;
}

export interface WorkspaceWriteRequest {
  expectedRevision: string;
  message: string;
  updates: WorkspaceWrite[];
}

export interface WorkspaceWriteResult {
  workspaceRevision: string;
  commitUrl?: string;
}

export interface WorkspaceWriter {
  commit(request: WorkspaceWriteRequest): Promise<WorkspaceWriteResult>;
}

export type ContextCloseoutErrorCode =
  | "CONTEXT_CLOSEOUT_UNAVAILABLE"
  | "CONTEXT_CLOSEOUT_FORBIDDEN"
  | "CONTEXT_CLOSEOUT_EVIDENCE_REQUIRED"
  | "CONTEXT_CLOSEOUT_STALE"
  | "CONTEXT_CLOSEOUT_WRITE_FORBIDDEN"
  | "CONTEXT_CLOSEOUT_INVALID_STATE";

export interface ContextCloseoutErrorDetails {
  code: ContextCloseoutErrorCode;
  message: string;
}

export interface QueryInput {
  query: string;
  scopes?: string[];
  maxChars?: number;
}

export interface QueryMatch {
  path: string;
  excerpt: string;
  sourceRevision: string;
  evidenceLevel: "Repository-observed";
  updatedAt: string;
}

export interface QueryResult {
  workspaceRevision: string;
  matches: QueryMatch[];
  totalChars: number;
  truncated: boolean;
}

export interface WorkspaceDocumentMetadata {
  updatedAt: string;
  size: number;
}

export interface WorkspaceSnapshot {
  readonly revision: string;
  readText(path: string): string;
  getMetadata(path: string): WorkspaceDocumentMetadata;
  listTextFiles(scopes?: string[]): string[];
}

export interface WorkspaceSource {
  createSnapshot(): Promise<WorkspaceSnapshot>;
}
