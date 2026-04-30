import { describe, expect, it } from "vitest";
import { signAccessToken, signRefreshToken, verifyAccessToken, verifyRefreshToken } from "../src/auth/jwt.js";

describe("jwt helpers", () => {
  it("signs and verifies access token claims", () => {
    const token = signAccessToken({
      sub: "user-1",
      tenantId: "tenant-1",
      email: "user@example.com",
      role: "owner"
    });
    const claims = verifyAccessToken(token);
    expect(claims.sub).toBe("user-1");
    expect(claims.tenantId).toBe("tenant-1");
  });

  it("signs and verifies refresh token claims", () => {
    const token = signRefreshToken({ sub: "user-1", sid: "session-1", tenantId: "tenant-1" });
    const claims = verifyRefreshToken(token);
    expect(claims.sid).toBe("session-1");
  });
});

