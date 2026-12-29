import { describe, expect, it } from "vitest";
import { evaluateOpportunity, isExpired } from "../src/lib/filters";
import type { RawOpportunity } from "../src/lib/types";

function item(overrides: Partial<RawOpportunity>): RawOpportunity {
  return {
    source: "test",
    sourceId: "1",
    title: "Remote illustration commission",
    category: "art_design",
    link: "https://example.com/job",
    deadline: "2027-01-10",
    payOrCost: "$80 via PayPal",
    payoutText: "PayPal",
    locationText: "Worldwide",
    employmentText: "Freelance",
    summary: "Part-time character art commission.",
    postedAt: "2026-12-01",
    ...overrides,
  };
}

describe("standing filters", () => {
  it("keeps a Philippines-friendly PayPal commission", () => {
    const decision = evaluateOpportunity(item({}));
    expect(decision.keep).toBe(true);
    expect(decision.payoutOk).toBe(true);
    expect(decision.aiRisk).toBe(false);
  });

  it("excludes AI-training and voice-cloning listings", () => {
    const decision = evaluateOpportunity(
      item({
        title: "Voice actor needed",
        category: "voice_music",
        summary: "We will clone your voice and use the recordings for AI training.",
      }),
    );
    expect(decision.keep).toBe(false);
    expect(decision.aiRisk).toBe(true);
  });

  it("rejects payout methods that do not work from the Philippines", () => {
    const decision = evaluateOpportunity(
      item({
        payOrCost: "Paid by Zelle only",
        payoutText: "Zelle only, US bank account required",
        summary: "US bank account required",
      }),
    );
    expect(decision.keep).toBe(false);
  });

  it("rejects native-accent and region-locked listings", () => {
    const british = evaluateOpportunity(
      item({
        title: "Native British English Speakers - Remote Freelance Audio Project",
        category: "voice_music",
        locationText: "Worldwide",
        summary: "Native British English speakers only.",
      }),
    );
    const pakistan = evaluateOpportunity(
      item({
        locationText: "Remote (Pakistan) · restricted · Pakistan",
        summary: "Open to applicants in Pakistan.",
      }),
    );
    expect(british.keep).toBe(false);
    expect(pakistan.keep).toBe(false);
  });

  it("rejects listings closed to the Philippines", () => {
    const decision = evaluateOpportunity(
      item({
        locationText: "United States only",
        summary: "Must reside in the US",
      }),
    );
    expect(decision.keep).toBe(false);
    expect(decision.openToPh).toBe(false);
  });

  it("archives items whose deadline has passed", () => {
    expect(isExpired("2026-12-01", "2026-12-29", "2026-11-01", "2026-11-01T00:00:00.000Z")).toBe(true);
    expect(isExpired("2027-01-10", "2026-12-29", "2026-12-01", "2026-12-01T00:00:00.000Z")).toBe(false);
    expect(isExpired(null, "2026-12-29", "2026-09-01", "2026-09-01T00:00:00.000Z")).toBe(true);
  });
});
