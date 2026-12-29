import { describe, expect, it } from "vitest";
import { convertToPhp, monthTotalPhp, monthlyTotals } from "../src/lib/earnings";
import type { Earning } from "../src/lib/types";

const earnings: Earning[] = [
  { id: "1", earnedOn: "2026-12-02", source: "Commission", amount: 50, currency: "USD", platform: "PayPal", amountPhp: 2900, fxRate: 58, notes: "" },
  { id: "2", earnedOn: "2026-12-20", source: "Contest", amount: 1500, currency: "PHP", platform: "GCash", amountPhp: 1500, fxRate: 1, notes: "" },
  { id: "3", earnedOn: "2026-11-11", source: "Ko-fi", amount: 10, currency: "USD", platform: "Ko-fi", amountPhp: 580, fxRate: 58, notes: "" },
];

describe("earnings totals", () => {
  it("converts foreign currency to PHP", () => {
    expect(convertToPhp(50, "USD", { USD: 58 })).toEqual({ amountPhp: 2900, rate: 58 });
    expect(convertToPhp(1500, "PHP", {})).toEqual({ amountPhp: 1500, rate: 1 });
  });

  it("sums a month in PHP", () => {
    expect(monthTotalPhp(earnings, "2026-12")).toBe(4400);
    expect(monthlyTotals(earnings)).toEqual([
      { month: "2026-11", totalPhp: 580, count: 1 },
      { month: "2026-12", totalPhp: 4400, count: 2 },
    ]);
  });
});
