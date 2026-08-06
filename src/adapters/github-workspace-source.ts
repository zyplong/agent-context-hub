import { Buffer } from "node:buffer";
import path from "node:path";

import type { WorkspaceSource } from "../domain/context.js";
import type { GitHubAccessTokenProvider } from "./github-app-token-provider.js";
import {
  ImmutableWorkspaceSnapshot,
  type SnapshotDocument,
} from "./immutable-workspace-snapshot.js";

const TEXT_EXTENSIONS = new Set([".md", ".yaml", ".yml", ".json", ".txt"]);

interface GitHubWorkspaceSourceOptions {
  owner: string;
  repo: string;
  branch?: string;
  rootPath?: string;
  accessTokenProvider: GitHubAccessTokenProvider;
  apiBaseUrl?: string;
  maxFiles?: number;
  maxBytes?: number;
  requestTimeoutMs?: number;
  fetchImpl?: typeof fetch;
}

interface GitHubCommit {
  sha: string;
  commit: {
    committer: { date: string };
    tree: { sha: string };
  };
}

interface GitHubTree {
  truncated: boolean;
  tree: GitHubTreeEntry[];
}

interface GitHubTreeEntry {
  path: string;
  mode: string;
  type: "blob" | "tree" | "commit";
  sha: string;
  size?: number;
}

interface GitHubBlob {
  encoding: "base64";
  content: string;
}

export class GitHubWorkspaceSource implements WorkspaceSource {
  readonly #branch: string;
  readonly #rootPath: string;
  readonly #apiBaseUrl: string;
  readonly #maxFiles: number;
  readonly #maxBytes: number;
  readonly #fetch: typeof fetch;
  readonly #accessTokenProvider: GitHubAccessTokenProvider;
  readonly #requestTimeoutMs: number;
  #cached?: { revision: string; snapshot: ImmutableWorkspaceSnapshot };

  constructor(private readonly options: GitHubWorkspaceSourceOptions) {
    if (!options.owner || !options.repo) {
      throw new Error("GitHub owner and repo are required");
    }
    this.#branch = options.branch ?? "main";
    this.#rootPath = normalizeGitHubRootPath(options.rootPath);
    this.#apiBaseUrl = options.apiBaseUrl ?? "https://api.github.com";
    this.#maxFiles = options.maxFiles ?? 500;
    this.#maxBytes = options.maxBytes ?? 20_000_000;
    this.#fetch = options.fetchImpl ?? fetch;
    this.#accessTokenProvider = options.accessTokenProvider;
    this.#requestTimeoutMs = options.requestTimeoutMs ?? 10_000;
  }

  async createSnapshot(): Promise<ImmutableWorkspaceSnapshot> {
    const repositoryPath = `/repos/${encodeURIComponent(this.options.owner)}/${encodeURIComponent(this.options.repo)}`;
    const commit = await this.#getJson<GitHubCommit>(
      `${repositoryPath}/commits/${encodeURIComponent(this.#branch)}`,
    );
    const revision = `github:${commit.sha}`;
    if (this.#cached?.revision === revision) {
      return this.#cached.snapshot;
    }
    const tree = await this.#getJson<GitHubTree>(
      `${repositoryPath}/git/trees/${encodeURIComponent(commit.commit.tree.sha)}?recursive=1`,
    );
    if (tree.truncated) {
      throw new Error("GitHub tree response was truncated; refusing partial context");
    }

    const entries = tree.tree
      .map((entry) => {
        const relativePath = toWorkspacePath(entry.path, this.#rootPath);
        return relativePath ? { ...entry, path: relativePath } : undefined;
      })
      .filter((entry): entry is GitHubTreeEntry =>
        entry !== undefined && isWorkspaceTextBlob(entry),
      )
      .sort((left, right) => left.path.localeCompare(right.path));
    if (this.#rootPath && entries.length === 0) {
      throw new Error(
        `GitHub workspace rootPath matched no supported text files: ${this.#rootPath}`,
      );
    }
    if (entries.length > this.#maxFiles) {
      throw new Error(
        `GitHub workspace has ${entries.length} text files; limit is ${this.#maxFiles}`,
      );
    }

    const totalBytes = entries.reduce((total, entry) => total + (entry.size ?? 0), 0);
    if (totalBytes > this.#maxBytes) {
      throw new Error(
        `GitHub workspace text size exceeds ${this.#maxBytes} bytes`,
      );
    }

    const documents = new Map<string, SnapshotDocument>();
    let decodedBytes = 0;
    for (const entry of entries) {
      const blob = await this.#getJson<GitHubBlob>(
        `${repositoryPath}/git/blobs/${encodeURIComponent(entry.sha)}`,
      );
      if (blob.encoding !== "base64") {
        throw new Error(`Unsupported GitHub blob encoding for ${entry.path}`);
      }
      const estimatedBytes = estimateBase64DecodedBytes(blob.content);
      if (decodedBytes + estimatedBytes > this.#maxBytes) {
        throw new Error(
          `GitHub workspace decoded text size exceeds ${this.#maxBytes} bytes`,
        );
      }
      const content = Buffer.from(blob.content, "base64").toString("utf8");
      decodedBytes += Buffer.byteLength(content, "utf8");
      if (decodedBytes > this.#maxBytes) {
        throw new Error(
          `GitHub workspace decoded text size exceeds ${this.#maxBytes} bytes`,
        );
      }
      documents.set(entry.path, {
        content,
        metadata: {
          updatedAt: commit.commit.committer.date,
          size: entry.size ?? 0,
        },
      });
    }

    const snapshot = new ImmutableWorkspaceSnapshot(documents, revision);
    this.#cached = { revision, snapshot };
    return snapshot;
  }

  async #getJson<T>(requestPath: string): Promise<T> {
    const accessToken = await this.#accessTokenProvider.getAccessToken();
    const response = await this.#fetch(
      new URL(requestPath, this.#apiBaseUrl),
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${accessToken}`,
          "X-GitHub-Api-Version": "2026-03-10",
        },
        signal: AbortSignal.timeout(this.#requestTimeoutMs),
      },
    );
    if (!response.ok) {
      throw new Error(`GitHub API request failed with ${response.status}: ${requestPath}`);
    }
    return (await response.json()) as T;
  }
}

function estimateBase64DecodedBytes(content: string): number {
  const normalizedLength = content.replace(/\s/g, "").length;
  return Math.ceil((normalizedLength * 3) / 4);
}

export function normalizeGitHubRootPath(value: string | undefined): string {
  const raw = (value ?? "").replaceAll("\\", "/");
  if (raw.startsWith("/") || /^[A-Za-z]:\//.test(raw)) {
    throw new Error("GitHub workspace rootPath must be a relative directory");
  }
  const normalized = raw.replace(/\/+$/g, "");
  if (!normalized || normalized === ".") {
    return "";
  }
  if (
    normalized
      .split("/")
      .some(
        (segment) =>
          !segment ||
          segment === "." ||
          segment === ".." ||
          segment.startsWith("."),
      )
  ) {
    throw new Error("GitHub workspace rootPath must be a relative directory");
  }
  return normalized;
}

function toWorkspacePath(entryPath: string, rootPath: string): string | undefined {
  const normalizedPath = entryPath.replaceAll("\\", "/");
  if (!rootPath) {
    return normalizedPath;
  }
  const prefix = `${rootPath}/`;
  return normalizedPath.startsWith(prefix)
    ? normalizedPath.slice(prefix.length)
    : undefined;
}

function isWorkspaceTextBlob(entry: GitHubTreeEntry): boolean {
  if (entry.type !== "blob" || entry.mode === "120000") {
    return false;
  }
  const normalizedPath = entry.path.replaceAll("\\", "/");
  if (
    !normalizedPath ||
    normalizedPath.startsWith("/") ||
    normalizedPath === ".." ||
    normalizedPath.startsWith("../") ||
    normalizedPath.includes("/../")
  ) {
    return false;
  }
  if (normalizedPath.split("/").some((segment) => segment.startsWith("."))) {
    return false;
  }
  return TEXT_EXTENSIONS.has(path.posix.extname(normalizedPath));
}
