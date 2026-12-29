import { haystack } from "./text";
import type { FilterDecision, RawOpportunity } from "./types";

const AI_PATTERNS = [
  /\bai[- ]training\b/,
  /\btrain(?:ing)? (?:an? |the |our |your )?(?:ai|model|llm|voice)\b/,
  /\bvoice[- ]clon/,
  /\bclone (?:your|my|their) voice\b/,
  /\bsynthetic voice\b/,
  /\bvoice dataset\b/,
  /\bsell (?:your|my) voice\b/,
  /\brlhf\b/,
  /\b(?:data labeling|data labelling|annotat(?:e|ion|or)).{0,40}\b(?:ai|model|llm)\b/,
  /\b(?:ai|model|llm).{0,40}\b(?:data labeling|data labelling|annotat(?:e|ion|or))\b/,
  /\brecord(?:ing)? (?:your|my) voice for (?:ai|a model|training)\b/,
];

const PH_OPEN = [
  "philippines",
  "filipino",
  "manila",
  "worldwide",
  "anywhere",
  "global",
  "world wide",
  "apac",
  "asia",
  "southeast asia",
  "south east asia",
  "remote",
];

const CLOSED_REGIONS = [
  "united states only",
  "us only",
  "usa only",
  "uk only",
  "canada only",
  "eu only",
  "europe only",
  "australia only",
  "india only",
  "must be located in the united states",
  "must reside in the us",
  "must be a us citizen",
  "us citizenship required",
  "japan only",
  "taiwan only",
  "pakistan only",
  "remote (pakistan)",
  "north america only",
  "north american time zones",
  "native british",
  "native australian",
  "native american english",
  "german speaking",
  "german-speaking",
];

const PH_PAYOUT = [
  { key: "paypal", label: "PayPal" },
  { key: "gcash", label: "GCash" },
  { key: "wise", label: "Wise" },
  { key: "payoneer", label: "Payoneer" },
  { key: "maya", label: "Maya" },
  { key: "bank transfer", label: "Bank transfer" },
  { key: "philippine bank", label: "Bank" },
  { key: "local bank", label: "Bank" },
  { key: "bpi", label: "BPI" },
  { key: "bdo", label: "BDO" },
  { key: "unionbank", label: "UnionBank" },
  { key: "remit", label: "Remittance" },
  { key: "western union", label: "Western Union" },
];

const BLOCKED_PAYOUT = [
  "zelle only",
  "venmo only",
  "cash app only",
  "us bank account required",
  "must have a us bank",
  "ssn required",
  "requires ssn",
  "w-2 only",
  "w2 only",
];

const FEE_PATTERNS = [
  /\bapplication fee\b/,
  /\bentry fee\b/,
  /\bpay to apply\b/,
  /\bregistration fee\b/,
  /\bmembership fee\b/,
  /\bsubscription required\b/,
  /\bpay \$ ?\d+/,
  /\b₱\s?[1-9]/,
];

const FULL_TIME = [/\bfull[- ]time\b/, /\b40 hours\b/, /\bexclusive employment\b/];
const PART_TIME = [
  /\bpart[- ]time\b/,
  /\bfreelance\b/,
  /\bcontract\b/,
  /\bproject\b/,
  /\bgig\b/,
  /\bcommission\b/,
  /\bflexible\b/,
  /\bworkshop\b/,
  /\baudition\b/,
  /\bcontest\b/,
  /\bgrant\b/,
];

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

export function detectAiRisk(text: string): boolean {
  return matchesAny(text, AI_PATTERNS);
}

export function detectPhPayout(text: string): { ok: boolean; blocked: boolean; method: string } {
  const blocked = BLOCKED_PAYOUT.some((phrase) => text.includes(phrase));
  const found = PH_PAYOUT.filter((item) => text.includes(item.key)).map((item) => item.label);
  const unique = [...new Set(found)];
  if (blocked) return { ok: false, blocked: true, method: unique.join(", ") };
  if (unique.length > 0) return { ok: true, blocked: false, method: unique.join(", ") };
  return { ok: false, blocked: false, method: "" };
}

export function detectOpenToPh(text: string, locationText: string): { open: boolean; unclear: boolean } {
  if (CLOSED_REGIONS.some((phrase) => text.includes(phrase))) {
    const mentionsPh = text.includes("philippines") || text.includes("filipino");
    if (!mentionsPh) return { open: false, unclear: false };
  }
  if (/\brestricted\b/.test(text) && !text.includes("philippines") && !text.includes("worldwide") && !text.includes("anywhere")) {
    return { open: false, unclear: false };
  }
  if (PH_OPEN.some((phrase) => text.includes(phrase))) return { open: true, unclear: false };
  if (!locationText.trim()) return { open: true, unclear: true };
  return { open: false, unclear: true };
}

export function evaluateOpportunity(item: RawOpportunity): FilterDecision {
  const text = haystack(
    item.title,
    item.summary,
    item.locationText,
    item.employmentText,
    item.payOrCost,
    item.payoutText,
  );
  const reasons: string[] = [];
  const aiRisk = detectAiRisk(text);
  const payout = detectPhPayout(haystack(item.payoutText, item.payOrCost, item.summary, item.title));
  const openness = detectOpenToPh(text, item.locationText);
  const fee = matchesAny(text, FEE_PATTERNS);
  const employment = haystack(item.employmentText, item.title);
  const fullTime = matchesAny(employment, FULL_TIME) || matchesAny(text, FULL_TIME);
  const partTime =
    matchesAny(employment, PART_TIME) ||
    item.category === "contest_grant" ||
    item.category === "theater" ||
    item.category === "creator_platform" ||
    item.category === "affiliate_donation";

  if (aiRisk) reasons.push("Mentions AI training or voice cloning");
  if (!openness.open) reasons.push("Not clearly open to Philippines-based applicants");
  if (payout.blocked) reasons.push("Payout method does not work from the Philippines");
  if (fee) reasons.push("Has a fee or paid signup");
  if (fullTime && !partTime) reasons.push("Looks full-time only");

  const zeroCost = !fee;
  const partTimeFriendly = partTime || !fullTime;
  const payoutOk = payout.ok || (!payout.blocked && openness.open);
  const needsReview =
    (!payout.ok && !payout.blocked) || openness.unclear || (fullTime && partTime);

  if (!payout.ok && !payout.blocked) reasons.push("Confirm a Philippines payout method");

  const hardFail = aiRisk || !openness.open || payout.blocked || fee || (fullTime && !partTime);

  return {
    keep: !hardFail,
    needsReview: !hardFail && needsReview,
    reasons,
    openToPh: openness.open,
    payoutOk,
    zeroCost,
    partTimeFriendly,
    aiRisk,
    phPayoutMethod: payout.method || (payoutOk ? "Confirm PayPal, GCash, Wise, or bank" : ""),
  };
}

export function isExpired(deadline: string | null, today: string, postedAt: string | null, firstSeenAt: string): boolean {
  if (deadline && deadline < today) return true;
  if (deadline) return false;
  const anchor = (postedAt || firstSeenAt).slice(0, 10);
  if (!anchor) return false;
  const start = new Date(`${anchor}T00:00:00+08:00`).getTime();
  const now = new Date(`${today}T00:00:00+08:00`).getTime();
  const days = Math.round((now - start) / 86_400_000);
  return days > 60;
}
