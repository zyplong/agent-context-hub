import path from "node:path";

import type {
  WorkspaceWriteRequest,
  WorkspaceWriteResult,
  WorkspaceWriter,
} from "../domain/context.js";
import type { GitHubAccessTokenProvider } from "./github-app-token-provider.js";
import { normalizeGitHubRootPath } from "./github-workspace-source.js";

interface GitHubWorkspaceWriterOptions {
  owner: string;
  repo: string;
  branch?: string;
  rootPath?: string;
  accessTokenProvider: GitHubAccessTokenProvider;
  apiBaseUrl?: string;
  requestTimeoutMs?: number;
  fetchImpl?: typeof fetch;
}

interface GitHubCommit {
  tree: { sha: string };
}

interface GitHubTree {
  sha: string;
}

interface GitHubCreatedCommit {
  sha: string;
  html_url?: string;
}

export class GitHubWorkspaceWriter implements WorkspaceWriter {
  readonly #branch: string;
  readonly #rootPath: string;
  readonly #apiBaseUrl: string;
  readonly #fetch: typeof fetch;
  readonly #accessTokenProvider: GitHubAccessTokenProvider;
  readonly #requestTimeoutMs: number;

  constructor(private readonly options: GitHubWorkspaceWriterOptions) {
    if (!options.owner || !options.repo) {
      throw new Error("GitHub owner and repo are required");
    }
    this.#branch = options.branch ?? "main";
    this.#rootPath = normalizeGitHubRootPath(options.rootPath);
    this.#apiBaseUrl = options.apiBaseUrl ?? "https://api.github.com";
    this.#fetch = options.fetchImpl ?? fetch;
    this.#accessTokenProvider = options.accessTokenProvider;
    this.#requestTimeoutMs = options.requestTimeoutMs ?? 10_000;
  }

  async commit(request: WorkspaceWriteRequest): Promise<WorkspaceWriteResult> {
    const parentSha = revisionSha(request.expectedRevision);
    if (request.updates.length === 0) {
      throw new Error("Workspace write requires at least one update");
    }
    const repositoryPath = `/repos/${encodeURIComponent(this.options.owner)}/${encodeURIComponent(this.options.repo)}`;
    const parent = await this.#requestJson<GitHubCommit>(
      `${repositoryPath}/git/commits/${encodeURIComponent(parentSha)}`,
    );
    const tree = await this.#requestJson<GitHubTree>(`${repositoryPath}/git/trees`, {
      method: "POST",
      body: {
        base_tree: parent.tree.sha,
        tree: request.updates.map((update) => ({
          path: toRepositoryPath(update.path, this.#rootPath),
          mode: "100644",
          type: "blob",
          content: update.content,
        })),
      },
    });
    const commit = await this.#requestJson<GitHubCreatedCommit>(
      `${repositoryPath}/git/commits`,
      {
        method: "POST",
        body: {
          message: request.message,
          tree: tree.sha,
          parents: [parentSha],
        },
      },
    );
    try {
      await this.#requestJson(`${repositoryPath}/git/refs/heads/${encodeURIComponent(this.#branch)}`, {
        method: "PATCH",
        body: { sha: commit.sha, force: false },
      });
    } catch (error) {
      if (error instanceof GitHubRequestError && [409, 422].includes(error.status)) {
        throw new Error(
          "GitHub rejected the write because the workspace revision is stale; reload context and retry.",
        );
      }
      throw error;
    }

    return {
      workspaceRevision: `github:${commit.sha}`,
      commitUrl: commit.html_url,
    };
  }

  async #requestJson<T>(
    requestPath: string,
    init: { method?: "POST" | "PATCH"; body?: object } = {},
  ): Promise<T> {
    const accessToken = await this.#accessTokenProvider.getAccessToken();
    const response = await this.#fetch(new URL(requestPath, this.#apiBaseUrl), {
      method: init.method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2026-03-10",
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(this.#requestTimeoutMs),
    });
    if (!response.ok) {
      throw new GitHubRequestError(response.status, requestPath);
    }
    return (await response.json()) as T;
  }
}

class GitHubRequestError extends Error {
  constructor(readonly status: number, requestPath: string) {
    super(`GitHub API request failed with ${status}: ${requestPath}`);
  }
}

function revisionSha(revision: string): string {
  if (!revision.startsWith("github:")) {
    throw new Error("GitHub workspace writer requires a github: workspace revision");
  }
  const sha = revision.slice("github:".length);
  if (!/^[a-f0-9]{7,64}$/i.test(sha)) {
    throw new Error("GitHub workspace revision is invalid");
  }
  return sha;
}

function toRepositoryPath(workspacePath: string, rootPath: string): string {
  const normalized = workspacePath.replaceAll("\\", "/");
  if (
    !normalized ||
    path.posix.isAbsolute(normalized) ||
    normalized === ".." ||
    normalized.startsWith("../") ||
    normalized.includes("/../") ||
    normalized.split("/").some((segment) => segment.startsWith("."))
  ) {
    throw new Error(`Invalid workspace write path: ${workspacePath}`);
  }
  return rootPath ? `${rootPath}/${normalized}` : normalized;
}
