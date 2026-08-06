import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import type {
  WorkspaceDocumentMetadata,
  WorkspaceSnapshot,
  WorkspaceSource,
} from "../domain/context.js";
import {
  ImmutableWorkspaceSnapshot,
  type SnapshotDocument,
} from "./immutable-workspace-snapshot.js";

const TEXT_EXTENSIONS = new Set([".md", ".yaml", ".yml", ".json", ".txt"]);

interface FileSystemWorkspaceOptions {
  maxFiles?: number;
  maxBytes?: number;
}

export class FileSystemWorkspaceSource implements WorkspaceSource {
  readonly #root: string;
  readonly #maxFiles: number;
  readonly #maxBytes: number;

  constructor(root: string, options: FileSystemWorkspaceOptions = {}) {
    this.#root = path.resolve(root);
    this.#maxFiles = options.maxFiles ?? 2_000;
    this.#maxBytes = options.maxBytes ?? 20_000_000;
  }

  async createSnapshot(): Promise<WorkspaceSnapshot> {
    const paths = (await this.#walk(this.#root)).sort();
    if (paths.length > this.#maxFiles) {
      throw new Error(
        `Workspace has ${paths.length} text files; limit is ${this.#maxFiles}`,
      );
    }

    const documents = new Map<string, SnapshotDocument>();
    let totalBytes = 0;

    for (const absolutePath of paths) {
      const fileStat = await stat(absolutePath);
      totalBytes += fileStat.size;
      if (totalBytes > this.#maxBytes) {
        throw new Error(
          `Workspace text size exceeds ${this.#maxBytes} bytes`,
        );
      }

      const relativePath = normalizeRelativePath(
        path.relative(this.#root, absolutePath),
      );
      documents.set(relativePath, {
        content: await readFile(absolutePath, "utf8"),
        metadata: {
          updatedAt: fileStat.mtime.toISOString(),
          size: fileStat.size,
        },
      });
    }

    return new ImmutableWorkspaceSnapshot(documents);
  }

  async #walk(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    const files: string[] = [];

    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") {
        continue;
      }

      const entryPath = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        continue;
      }
      if (entry.isDirectory()) {
        files.push(...(await this.#walk(entryPath)));
        continue;
      }
      if (entry.isFile() && TEXT_EXTENSIONS.has(path.extname(entry.name))) {
        files.push(entryPath);
      }
    }

    return files;
  }
}

function normalizeRelativePath(value: string): string {
  return value.replaceAll("\\", "/").replace(/^\.\//, "").replace(/\/$/, "");
}
