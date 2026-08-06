import { createHash } from "node:crypto";
import path from "node:path";

import type {
  WorkspaceDocumentMetadata,
  WorkspaceSnapshot,
} from "../domain/context.js";

export interface SnapshotDocument {
  content: string;
  metadata: WorkspaceDocumentMetadata;
}

export class ImmutableWorkspaceSnapshot implements WorkspaceSnapshot {
  readonly revision: string;

  constructor(
    private readonly documents: ReadonlyMap<string, SnapshotDocument>,
    revision?: string,
  ) {
    this.revision = revision ?? computeContentRevision(documents);
  }

  readText(documentPath: string): string {
    return this.#getDocument(documentPath).content;
  }

  getMetadata(documentPath: string): WorkspaceDocumentMetadata {
    return this.#getDocument(documentPath).metadata;
  }

  listTextFiles(scopes: string[] = []): string[] {
    const normalizedScopes = scopes.map(validateRelativePath);
    return [...this.documents.keys()].filter((file) => {
      if (normalizedScopes.length === 0) {
        return true;
      }
      return normalizedScopes.some(
        (scope) => file === scope || file.startsWith(`${scope}/`),
      );
    });
  }

  #getDocument(documentPath: string): SnapshotDocument {
    const normalizedPath = validateRelativePath(documentPath);
    const document = this.documents.get(normalizedPath);
    if (!document) {
      throw new Error(`Workspace document does not exist: ${normalizedPath}`);
    }
    return document;
  }
}

function computeContentRevision(
  documents: ReadonlyMap<string, SnapshotDocument>,
): string {
  const hash = createHash("sha256");
  for (const [documentPath, document] of [...documents].sort(([a], [b]) => a.localeCompare(b))) {
    hash.update(documentPath);
    hash.update("\0");
    hash.update(document.content);
    hash.update("\0");
  }
  return `sha256:${hash.digest("hex")}`;
}

function validateRelativePath(value: string): string {
  const normalized = value.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/$/, "");
  if (
    !normalized ||
    normalized === ".." ||
    normalized.startsWith("../") ||
    path.isAbsolute(value)
  ) {
    throw new Error(`Invalid workspace-relative path: ${value}`);
  }
  return normalized;
}
