import { describe, expect, it } from "vitest";
import { createSessionCookie, hasValidSession, passwordMatches } from "../src/lib/auth";

const env = { AUTH_ENABLED: "true", OWNER_PASSWORD: "correct-horse", SESSION_SECRET: "session-secret-value" };

describe("owner sign-in", () => {
  it("accepts the owner password and rejects a wrong one", async () => {
    expect(await passwordMatches(env, "correct-horse")).toBe(true);
    expect(await passwordMatches(env, "wrong")).toBe(false);
  });

  it("accepts a signed session cookie and rejects a tampered one", async () => {
    const cookie = await createSessionCookie(env, false);
    const value = cookie.split(";")[0];
    const request = new Request("https://art-income-tracker.pages.dev/api/opportunities", {
      headers: { cookie: value },
    });
    expect(await hasValidSession(request, env)).toBe(true);
    const tampered = new Request("https://art-income-tracker.pages.dev/api/opportunities", {
      headers: { cookie: `${value}x` },
    });
    expect(await hasValidSession(tampered, env)).toBe(false);
  });
});
