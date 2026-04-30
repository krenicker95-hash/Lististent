import { describe, expect, it } from "vitest";
import { hashToken } from "../src/auth/crypto.js";

describe("hashToken", () => {
  it("creates deterministic sha256 hashes", () => {
    const a = hashToken("abc");
    const b = hashToken("abc");
    const c = hashToken("def");
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toHaveLength(64);
  });
});

