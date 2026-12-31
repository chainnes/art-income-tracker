import { describe, expect, it } from "vitest";
import { buildDigest } from "../src/lib/digest";
import { DEFAULT_DIGEST_TO, DEFAULT_RESEND_FROM, mailReady, readMailConfig, sendDigestEmail } from "../src/lib/mail";
import type { Earning, Opportunity } from "../src/lib/types";

const opportunity: Opportunity = {
  id: "opp1",
  title: "Manila mural workshop stipend",
  category: "theater",
  link: "https://example.com/workshop",
  deadline: "2026-12-31",
  payOrCost: "₱3,000 stipend",
  phPayoutMethod: "Bank transfer",
  status: "not_started",
  notes: "",
  source: "manual",
  sourceId: "m1",
  summary: "Workshop in Manila",
  locationText: "Manila",
  employmentText: "Workshop",
  openToPh: true,
  payoutOk: true,
  zeroCost: true,
  partTimeFriendly: true,
  aiRisk: false,
  needsReview: false,
  reviewReasons: "",
  archived: false,
  archivedReason: "",
  postedAt: "2026-12-28",
  firstSeenAt: "2026-12-28T10:00:00.000Z",
  updatedAt: "2026-12-28T10:00:00.000Z",
};

const earning: Earning = {
  id: "e1",
  earnedOn: "2026-12-15",
  source: "Portrait commission",
  amount: 2500,
  currency: "PHP",
  platform: "GCash",
  amountPhp: 2500,
  fxRate: 1,
  notes: "",
};

describe("digest rendering", () => {
  it("includes new items, deadlines, and monthly earnings", () => {
    const digest = buildDigest({
      opportunities: [opportunity],
      earnings: [earning],
      generatedAt: new Date("2026-12-29T12:00:00+08:00"),
      frequency: "weekly",
    });
    expect(digest.subject).toContain("2026-12-29");
    expect(digest.html).toContain("Manila mural workshop stipend");
    expect(digest.html).toContain("Deadlines this week");
    expect(digest.html).toContain("Portrait commission");
    expect(digest.text).toContain("Earnings for 2026-12");
    expect(digest.monthEarningsPhp).toBe(2500);
  });

  it("defaults the recipient and Resend sender, and prefers Resend", () => {
    const config = readMailConfig({ RESEND_API_KEY: "re_test" } as NodeJS.ProcessEnv);
    expect(config.to).toBe(DEFAULT_DIGEST_TO);
    expect(config.resendFrom).toBe(DEFAULT_RESEND_FROM);
    expect(mailReady(config)).toEqual({ ok: true, reason: "resend" });
  });

  it("uses Gmail only when Resend is missing", () => {
    const config = readMailConfig({
      GMAIL_ADDRESS: "sender@example.com",
      GMAIL_APP_PASSWORD: "app-password",
    } as NodeJS.ProcessEnv);
    expect(mailReady(config)).toEqual({ ok: true, reason: "gmail" });
  });

  it("sends through the Resend REST API", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(url), init: init ?? {} });
      return new Response(JSON.stringify({ id: "email_123" }), { status: 200 });
    }) as typeof fetch;
    try {
      const result = await sendDigestEmail({
        subject: "Art income digest",
        html: "<p>Digest</p>",
        text: "Digest",
        idempotencyKey: "art-income-digest/2026-12-31/weekly",
        config: readMailConfig({
          RESEND_API_KEY: "re_test",
          RESEND_FROM: "Art Income <digest@example.com>",
          DIGEST_TO: "owner@example.com",
        } as NodeJS.ProcessEnv),
      });
      expect(result.reason).toBe("resend");
      expect(calls).toHaveLength(1);
      expect(calls[0].url).toBe("https://api.resend.com/emails");
      const headers = calls[0].init.headers as Record<string, string>;
      expect(headers.authorization).toBe("Bearer re_test");
      expect(headers["idempotency-key"]).toBe("art-income-digest/2026-12-31/weekly");
      expect(JSON.parse(String(calls[0].init.body))).toMatchObject({
        from: "Art Income <digest@example.com>",
        to: ["owner@example.com"],
        subject: "Art income digest",
      });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("skips mail when neither Resend nor Gmail is configured", async () => {
    const result = await sendDigestEmail({
      subject: "Digest",
      html: "<p>Digest</p>",
      text: "Digest",
      config: readMailConfig({} as NodeJS.ProcessEnv),
    });
    expect(result).toEqual({
      sent: false,
      skipped: true,
      reason: "RESEND_API_KEY is not set and Gmail fallback secrets are missing",
    });
  });
});
