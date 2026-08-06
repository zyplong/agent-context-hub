import { createHash, timingSafeEqual } from "node:crypto";

export interface DeviceTokenGrant {
  deviceId: string;
  token: string;
  scopes: string[];
}

export interface DeviceIdentity {
  deviceId: string;
  scopes: readonly string[];
}

interface StoredGrant {
  deviceId: string;
  tokenHash: Buffer;
  scopes: readonly string[];
}

export class DeviceTokenAuthorizer {
  readonly #grants = new Map<string, StoredGrant>();

  constructor(grants: DeviceTokenGrant[]) {
    if (grants.length === 0) {
      throw new Error("At least one device token grant is required");
    }
    for (const grant of grants) {
      if (!grant.deviceId || !grant.token || grant.scopes.length === 0) {
        throw new Error("Each device token grant needs a deviceId, token, and scope");
      }
      if (this.#grants.has(grant.deviceId)) {
        throw new Error(`Duplicate deviceId: ${grant.deviceId}`);
      }
      const tokenHash = hashToken(grant.token);
      if (
        [...this.#grants.values()].some((existing) =>
          timingSafeEqual(existing.tokenHash, tokenHash),
        )
      ) {
        throw new Error("Every device token must be unique");
      }
      this.#grants.set(grant.deviceId, {
        deviceId: grant.deviceId,
        tokenHash,
        scopes: [...new Set(grant.scopes)],
      });
    }
  }

  authorize(
    authorizationHeader: string | undefined,
    requiredScope: string,
  ): DeviceIdentity | undefined {
    const token = parseBearerToken(authorizationHeader);
    if (!token) {
      return undefined;
    }

    const candidateHash = hashToken(token);
    for (const grant of this.#grants.values()) {
      if (
        timingSafeEqual(grant.tokenHash, candidateHash) &&
        grant.scopes.includes(requiredScope)
      ) {
        return { deviceId: grant.deviceId, scopes: grant.scopes };
      }
    }
    return undefined;
  }

  revoke(deviceId: string): boolean {
    return this.#grants.delete(deviceId);
  }
}

function parseBearerToken(value: string | undefined): string | undefined {
  if (!value?.startsWith("Bearer ")) {
    return undefined;
  }
  const token = value.slice("Bearer ".length).trim();
  return token || undefined;
}

function hashToken(token: string): Buffer {
  return createHash("sha256").update(token).digest();
}
