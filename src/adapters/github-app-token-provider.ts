import { createSign } from "node:crypto";

export interface GitHubAccessTokenProvider {
  getAccessToken(): Promise<string>;
}

interface GitHubAppInstallationTokenProviderOptions {
  appId: string;
  installationId: string;
  privateKey: string;
  apiBaseUrl?: string;
  fetchImpl?: typeof fetch;
}

interface InstallationAccessTokenResponse {
  token: string;
  expires_at: string;
}

export class GitHubAppInstallationTokenProvider
  implements GitHubAccessTokenProvider
{
  readonly #apiBaseUrl: string;
  readonly #fetch: typeof fetch;
  #cached?: { token: string; expiresAt: number };

  constructor(private readonly options: GitHubAppInstallationTokenProviderOptions) {
    if (!options.appId || !options.installationId || !options.privateKey) {
      throw new Error("GitHub App appId, installationId, and privateKey are required");
    }
    this.#apiBaseUrl = options.apiBaseUrl ?? "https://api.github.com";
    this.#fetch = options.fetchImpl ?? fetch;
  }

  async getAccessToken(): Promise<string> {
    if (this.#cached && this.#cached.expiresAt > Date.now() + 60_000) {
      return this.#cached.token;
    }

    const response = await this.#fetch(
      new URL(
        `/app/installations/${encodeURIComponent(this.options.installationId)}/access_tokens`,
        this.#apiBaseUrl,
      ),
      {
        method: "POST",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${createAppJwt(this.options.appId, this.options.privateKey)}`,
          "X-GitHub-Api-Version": "2026-03-10",
        },
      },
    );
    if (!response.ok) {
      throw new Error(
        `GitHub App token request failed with ${response.status}`,
      );
    }

    const payload = (await response.json()) as InstallationAccessTokenResponse;
    const expiresAt = Date.parse(payload.expires_at);
    if (!payload.token || Number.isNaN(expiresAt)) {
      throw new Error("GitHub App token response is missing token or expires_at");
    }
    this.#cached = { token: payload.token, expiresAt };
    return payload.token;
  }
}

function createAppJwt(appId: string, privateKey: string): string {
  const nowSeconds = Math.floor(Date.now() / 1_000);
  const header = base64UrlJson({ alg: "RS256", typ: "JWT" });
  const payload = base64UrlJson({
    iat: nowSeconds - 60,
    exp: nowSeconds + 9 * 60,
    iss: appId,
  });
  const unsignedToken = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(unsignedToken);
  signer.end();
  return `${unsignedToken}.${signer.sign(privateKey).toString("base64url")}`;
}

function base64UrlJson(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}
