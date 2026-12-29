import { mkdirSync, writeFileSync } from "node:fs";
import { buildDigest } from "../src/lib/digest";
import type { Earning, Opportunity } from "../src/lib/types";

const opportunities: Opportunity[] = [
  {
    id: "1",
    title: "Character illustration commission",
    category: "art_design",
    link: "https://onlyhiring.hassandev.me/jobs/art1",
    deadline: "2027-01-08",
    payOrCost: "$120 via PayPal",
    phPayoutMethod: "PayPal",
    status: "not_started",
    notes: "",
    source: "onlyhiring",
    sourceId: "art1",
    summary: "Paid character art.",
    locationText: "Worldwide",
    employmentText: "Freelance",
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
  },
  {
    id: "2",
    title: "Manila community theater audition",
    category: "theater",
    link: "https://example.com/audition",
    deadline: "2026-12-31",
    payOrCost: "Stipend, confirm amount",
    phPayoutMethod: "Bank transfer",
    status: "applied",
    notes: "",
    source: "manual",
    sourceId: "audition",
    summary: "Open call in Manila.",
    locationText: "Manila",
    employmentText: "Audition",
    openToPh: true,
    payoutOk: true,
    zeroCost: true,
    partTimeFriendly: true,
    aiRisk: false,
    needsReview: false,
    reviewReasons: "",
    archived: false,
    archivedReason: "",
    postedAt: "2026-12-20",
    firstSeenAt: "2026-12-20T10:00:00.000Z",
    updatedAt: "2026-12-20T10:00:00.000Z",
  },
];

const earnings: Earning[] = [
  {
    id: "e1",
    earnedOn: "2026-12-12",
    source: "Portrait commission",
    amount: 3500,
    currency: "PHP",
    platform: "GCash",
    amountPhp: 3500,
    fxRate: 1,
    notes: "",
  },
  {
    id: "e2",
    earnedOn: "2026-12-22",
    source: "Ko-fi tips",
    amount: 20,
    currency: "USD",
    platform: "Ko-fi",
    amountPhp: 1160,
    fxRate: 58,
    notes: "",
  },
];

const digest = buildDigest({
  opportunities,
  earnings,
  generatedAt: new Date("2026-12-29T20:00:00+08:00"),
  frequency: "weekly",
});

mkdirSync("tmp", { recursive: true });
writeFileSync("tmp/sample-digest.html", digest.html);
console.log(digest.subject);
console.log("wrote tmp/sample-digest.html");
