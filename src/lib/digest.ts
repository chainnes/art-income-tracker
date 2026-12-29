import { CATEGORY_LABELS, STATUS_LABELS, type Earning, type Opportunity } from "./types";
import { formatPhp, monthTotalPhp } from "./earnings";
import { addDays, escapeHtml, manilaMonth, manilaToday } from "./text";

export type DigestInput = {
  opportunities: Opportunity[];
  earnings: Earning[];
  generatedAt?: Date;
  frequency: "weekly" | "daily";
};

export type DigestModel = {
  subject: string;
  newItems: Opportunity[];
  deadlines: Opportunity[];
  month: string;
  monthEarningsPhp: number;
  earnings: Earning[];
  html: string;
  text: string;
};

function isNew(item: Opportunity, since: string): boolean {
  return item.firstSeenAt.slice(0, 10) >= since && !item.archived && item.status !== "skipped";
}

export function buildDigest(input: DigestInput): DigestModel {
  const now = input.generatedAt ?? new Date();
  const today = manilaToday(now);
  const windowDays = input.frequency === "daily" ? 1 : 7;
  const since = addDays(today, -windowDays);
  const weekEnd = addDays(today, 7);
  const month = manilaMonth(now);
  const active = input.opportunities.filter((item) => !item.archived && item.status !== "skipped" && !item.aiRisk);
  const newItems = active.filter((item) => isNew(item, since)).slice(0, 25);
  const deadlines = active
    .filter((item) => item.deadline && item.deadline >= today && item.deadline <= weekEnd)
    .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""));
  const monthEarnings = input.earnings.filter((earning) => earning.earnedOn.startsWith(month));
  const monthEarningsPhp = monthTotalPhp(input.earnings, month);
  const subject = `Art income digest · ${today}`;

  const textLines = [
    subject,
    "",
    `New opportunities (${newItems.length})`,
    ...newItems.map((item) => `- ${item.title} [${CATEGORY_LABELS[item.category]}] ${item.link}`),
    "",
    `Deadlines this week (${deadlines.length})`,
    ...deadlines.map((item) => `- ${item.deadline}: ${item.title} (${STATUS_LABELS[item.status]}) ${item.link}`),
    "",
    `Earnings for ${month}: ${formatPhp(monthEarningsPhp)}`,
    ...monthEarnings.map((earning) => `- ${earning.earnedOn}: ${earning.source} ${earning.amount} ${earning.currency} via ${earning.platform}`),
  ];

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;background:#f6f1e8;color:#1d1914;font-family:Georgia,serif;">
  <div style="max-width:680px;margin:0 auto;padding:28px 20px;">
    <p style="letter-spacing:.16em;text-transform:uppercase;font-size:12px;color:#8a5a2b;">Art Income Tracker</p>
    <h1 style="font-size:28px;margin:0 0 8px;">Your ${escapeHtml(input.frequency)} digest</h1>
    <p style="margin:0 0 24px;color:#5c5348;">${escapeHtml(today)} · Asia/Manila</p>
    <section style="background:#fffaf3;border:1px solid #e4d7c5;border-radius:16px;padding:18px;margin-bottom:16px;">
      <h2 style="margin:0 0 12px;font-size:20px;">New opportunities</h2>
      ${
        newItems.length
          ? newItems
              .map(
                (item) => `<p style="margin:0 0 12px;"><a href="${escapeHtml(item.link)}" style="color:#8a3d12;">${escapeHtml(item.title)}</a><br>
                <span style="color:#5c5348;font-size:14px;">${escapeHtml(CATEGORY_LABELS[item.category])} · ${escapeHtml(item.payOrCost || "Pay not listed")} · ${escapeHtml(item.phPayoutMethod || "Confirm PH payout")}</span></p>`,
              )
              .join("")
          : `<p style="color:#5c5348;">No new matching opportunities in this window.</p>`
      }
    </section>
    <section style="background:#fffaf3;border:1px solid #e4d7c5;border-radius:16px;padding:18px;margin-bottom:16px;">
      <h2 style="margin:0 0 12px;font-size:20px;">Deadlines this week</h2>
      ${
        deadlines.length
          ? deadlines
              .map(
                (item) => `<p style="margin:0 0 12px;"><strong>${escapeHtml(item.deadline ?? "")}</strong> · <a href="${escapeHtml(item.link)}" style="color:#8a3d12;">${escapeHtml(item.title)}</a><br>
                <span style="color:#5c5348;font-size:14px;">${escapeHtml(STATUS_LABELS[item.status])}</span></p>`,
              )
              .join("")
          : `<p style="color:#5c5348;">No tracked deadlines in the next seven days.</p>`
      }
    </section>
    <section style="background:#fffaf3;border:1px solid #e4d7c5;border-radius:16px;padding:18px;">
      <h2 style="margin:0 0 12px;font-size:20px;">Earnings this month</h2>
      <p style="font-size:28px;margin:0 0 12px;">${escapeHtml(formatPhp(monthEarningsPhp))}</p>
      ${
        monthEarnings.length
          ? monthEarnings
              .map(
                (earning) =>
                  `<p style="margin:0 0 8px;color:#5c5348;">${escapeHtml(earning.earnedOn)} · ${escapeHtml(earning.source)} · ${escapeHtml(String(earning.amount))} ${escapeHtml(earning.currency)} · ${escapeHtml(earning.platform)}</p>`,
              )
              .join("")
          : `<p style="color:#5c5348;">No earnings logged yet this month.</p>`
      }
    </section>
  </div>
</body>
</html>`;

  return {
    subject,
    newItems,
    deadlines,
    month,
    monthEarningsPhp,
    earnings: monthEarnings,
    html,
    text: textLines.join("\n"),
  };
}
