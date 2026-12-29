import { describe, expect, it } from "vitest";
import { buildDigest } from "../src/lib/digest";
import { mailReady, readMailConfig } from "../src/lib/mail";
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

  it("skips mail when secrets are missing", () => {
    const ready = mailReady(readMailConfig({} as NodeJS.ProcessEnv));
    expect(ready.ok).toBe(false);
  });
});
