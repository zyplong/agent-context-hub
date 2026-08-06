import { describe, expect, it } from "vitest";

import { DeviceTokenAuthorizer } from "../src/http/device-token-authorizer.js";

describe("DeviceTokenAuthorizer", () => {
  it("keeps device tokens distinct and can revoke a device", () => {
    const authorizer = new DeviceTokenAuthorizer([
      { deviceId: "codex-laptop", token: "token-a", scopes: ["context:read"] },
      { deviceId: "claude-desktop", token: "token-b", scopes: ["context:read"] },
    ]);

    expect(authorizer.authorize("Bearer token-a", "context:read")).toMatchObject({
      deviceId: "codex-laptop",
    });
    expect(authorizer.revoke("codex-laptop")).toBe(true);
    expect(authorizer.authorize("Bearer token-a", "context:read")).toBeUndefined();
    expect(authorizer.revoke("codex-laptop")).toBe(false);
  });

  it("rejects duplicate device IDs and token values", () => {
    expect(
      () =>
        new DeviceTokenAuthorizer([
          { deviceId: "device-a", token: "token-a", scopes: ["context:read"] },
          { deviceId: "device-a", token: "token-b", scopes: ["context:read"] },
        ]),
    ).toThrow("Duplicate deviceId");
    expect(
      () =>
        new DeviceTokenAuthorizer([
          { deviceId: "device-a", token: "token-a", scopes: ["context:read"] },
          { deviceId: "device-b", token: "token-a", scopes: ["context:read"] },
        ]),
    ).toThrow("Every device token must be unique");
  });
});
