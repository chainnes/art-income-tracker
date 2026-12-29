import { describe, expect, it } from "vitest";
import { allowWrite, resetRateLimit } from "../src/lib/rate-limit";
import { authEnabled } from "../src/lib/auth";

describe("prototype access", () => {
  it("leaves owner auth off unless AUTH_ENABLED is true", () => {
    expect(authEnabled({})).toBe(false);
    expect(authEnabled({ AUTH_ENABLED: "false" })).toBe(false);
    expect(authEnabled({ AUTH_ENABLED: "true" })).toBe(true);
  });

  it("rate-limits repeated writes from the same client", () => {
    resetRateLimit();
    const now = 1_000;
    for (let i = 0; i < 3; i += 1) expect(allowWrite("ip:/api/earnings", 3, 60_000, now)).toBe(true);
    expect(allowWrite("ip:/api/earnings", 3, 60_000, now)).toBe(false);
    expect(allowWrite("ip:/api/earnings", 3, 60_000, now + 60_000)).toBe(true);
  });
});
