import { evaluateOpportunity } from "../src/lib/filters";
import { buildDigest } from "../src/lib/digest";
import { sendDigestEmail } from "../src/lib/mail";
import { fetchAllSources } from "../src/lib/sources";
import { manilaToday } from "../src/lib/text";
import type { Opportunity } from "../src/lib/types";

function frequency(): "weekly" | "daily" {
  return process.env.DIGEST_FREQUENCY?.trim().toLowerCase() === "daily" ? "daily" : "weekly";
}

function shouldRunToday(now = new Date()): boolean {
  if (process.env.DIGEST_FORCE === "1") return true;
  if (frequency() === "daily") return true;
  const weekday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Manila", weekday: "short" }).format(now);
  return weekday === "Sun";
}

async function main() {
  if (!shouldRunToday()) {
    console.log("digest: skipped because today is not the weekly send day");
    return;
  }

  const { items, report } = await fetchAllSources();
  const today = manilaToday();
  const opportunities: Opportunity[] = items.flatMap((item, index) => {
    const decision = evaluateOpportunity(item);
    if (!decision.keep) return [];
    return [{
      id: `${item.source}-${item.sourceId}-${index}`,
      title: item.title,
      category: item.category,
      link: item.link,
      deadline: item.deadline,
      payOrCost: item.payOrCost,
      phPayoutMethod: decision.phPayoutMethod,
      status: "not_started",
      notes: "",
      source: item.source,
      sourceId: item.sourceId,
      summary: item.summary,
      locationText: item.locationText,
      employmentText: item.employmentText,
      openToPh: decision.openToPh,
      payoutOk: decision.payoutOk,
      zeroCost: decision.zeroCost,
      partTimeFriendly: decision.partTimeFriendly,
      aiRisk: decision.aiRisk,
      needsReview: decision.needsReview,
      reviewReasons: decision.reasons.join("; "),
      archived: Boolean(item.deadline && item.deadline < today),
      archivedReason: "",
      postedAt: item.postedAt,
      firstSeenAt: `${today}T12:00:00.000Z`,
      updatedAt: `${today}T12:00:00.000Z`,
    }];
  });

  const digest = buildDigest({
    opportunities,
    earnings: [],
    frequency: frequency(),
  });
  const failed = report.filter((entry) => !entry.ok).map((entry) => entry.name);
  if (failed.length) {
    digest.text += `\n\nSources that failed: ${failed.join(", ")}`;
  }

  if (process.argv.includes("--dry-run")) {
    console.log(digest.subject);
    console.log(digest.text);
    console.log("digest: dry run, no email sent");
    return;
  }

  const result = await sendDigestEmail({
    subject: digest.subject,
    html: digest.html,
    text: digest.text,
    idempotencyKey: `art-income-digest/${today}/${frequency()}`,
  });
  if (result.skipped) {
    console.log(`digest: skipped sending (${result.reason})`);
    return;
  }
  console.log(`digest: sent via ${result.reason}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
