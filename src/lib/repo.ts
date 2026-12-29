import { randomUUID } from "node:crypto";
import { sql } from "./db";
import { convertToPhp } from "./earnings";
import { evaluateOpportunity, isExpired } from "./filters";
import { phpRates } from "./fx";
import { fetchAllSources } from "./sources";
import { manilaToday, safeHttpUrl } from "./text";
import {
  CATEGORIES,
  STATUSES,
  type Category,
  type Earning,
  type Opportunity,
  type OpportunityStatus,
  type RawOpportunity,
  type SourceReport,
} from "./types";

type OpportunityRow = {
  id: string;
  title: string;
  category: Category;
  link: string;
  deadline: string | Date | null;
  pay_or_cost: string;
  ph_payout_method: string;
  status: OpportunityStatus;
  notes: string;
  source: string;
  source_id: string;
  summary: string;
  location_text: string;
  employment_text: string;
  open_to_ph: boolean;
  payout_ok: boolean;
  zero_cost: boolean;
  part_time_friendly: boolean;
  ai_risk: boolean;
  needs_review: boolean;
  review_reasons: string;
  archived: boolean;
  archived_reason: string;
  posted_at: string | Date | null;
  first_seen_at: string | Date;
  updated_at: string | Date;
};

type EarningRow = {
  id: string;
  earned_on: string | Date;
  source: string;
  amount: string | number;
  currency: string;
  platform: string;
  amount_php: string | number;
  fx_rate: string | number;
  notes: string;
};

function asDate(value: string | Date | null): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function asIso(value: string | Date): string {
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

function mapOpportunity(row: OpportunityRow): Opportunity {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    link: row.link,
    deadline: asDate(row.deadline),
    payOrCost: row.pay_or_cost,
    phPayoutMethod: row.ph_payout_method,
    status: row.status,
    notes: row.notes,
    source: row.source,
    sourceId: row.source_id,
    summary: row.summary,
    locationText: row.location_text,
    employmentText: row.employment_text,
    openToPh: row.open_to_ph,
    payoutOk: row.payout_ok,
    zeroCost: row.zero_cost,
    partTimeFriendly: row.part_time_friendly,
    aiRisk: row.ai_risk,
    needsReview: row.needs_review,
    reviewReasons: row.review_reasons,
    archived: row.archived,
    archivedReason: row.archived_reason,
    postedAt: asDate(row.posted_at),
    firstSeenAt: asIso(row.first_seen_at),
    updatedAt: asIso(row.updated_at),
  };
}

function mapEarning(row: EarningRow): Earning {
  return {
    id: row.id,
    earnedOn: asDate(row.earned_on) ?? "",
    source: row.source,
    amount: Number(row.amount),
    currency: row.currency,
    platform: row.platform,
    amountPhp: Number(row.amount_php),
    fxRate: Number(row.fx_rate),
    notes: row.notes,
  };
}

export async function listOpportunities(ownerKey: string, includeArchived = false): Promise<Opportunity[]> {
  const rows = await sql<OpportunityRow>(
    `select * from opportunities
     where owner_key = $1 and ($2::boolean or archived = false)
     order by deadline nulls last, first_seen_at desc`,
    [ownerKey, includeArchived],
  );
  return rows.map(mapOpportunity);
}

export async function listEarnings(ownerKey: string): Promise<Earning[]> {
  const rows = await sql<EarningRow>(
    "select * from earnings where owner_key = $1 order by earned_on desc, created_at desc",
    [ownerKey],
  );
  return rows.map(mapEarning);
}

export async function getSettings(ownerKey: string): Promise<{ digestFrequency: "weekly" | "daily"; digestEmail: string }> {
  const rows = await sql<{ digest_frequency: string; digest_email: string }>(
    "select digest_frequency, digest_email from settings where owner_key = $1",
    [ownerKey],
  );
  const row = rows[0];
  return {
    digestFrequency: row?.digest_frequency === "daily" ? "daily" : "weekly",
    digestEmail: row?.digest_email ?? "",
  };
}

export async function saveSettings(ownerKey: string, digestFrequency: "weekly" | "daily", digestEmail: string): Promise<void> {
  await sql(
    `insert into settings (owner_key, digest_frequency, digest_email, updated_at)
     values ($1, $2, $3, now())
     on conflict (owner_key) do update set digest_frequency = excluded.digest_frequency, digest_email = excluded.digest_email, updated_at = now()`,
    [ownerKey, digestFrequency, digestEmail],
  );
}

export async function archiveExpired(ownerKey: string): Promise<number> {
  const today = manilaToday();
  const rows = await sql<OpportunityRow>("select * from opportunities where owner_key = $1 and archived = false", [ownerKey]);
  let count = 0;
  for (const row of rows) {
    if (isExpired(asDate(row.deadline), today, asDate(row.posted_at), asIso(row.first_seen_at))) {
      await sql(
        "update opportunities set archived = true, archived_reason = $3, updated_at = now() where id = $1 and owner_key = $2",
        [row.id, ownerKey, row.deadline ? "Deadline passed" : "No deadline and older than 60 days"],
      );
      count += 1;
    }
  }
  return count;
}

async function upsertFetched(ownerKey: string, item: RawOpportunity): Promise<"added" | "updated" | "skipped"> {
  const link = safeHttpUrl(item.link);
  if (!link) return "skipped";
  const decision = evaluateOpportunity(item);
  if (!decision.keep) {
    await sql(
      `update opportunities
       set archived = true, archived_reason = $4, updated_at = now()
       where owner_key = $1 and source = $2 and source_id = $3 and archived = false and source <> 'manual'`,
      [ownerKey, item.source, item.sourceId, "No longer matches standing filters"],
    );
    return "skipped";
  }
  const existing = await sql<{ id: string }>(
    "select id from opportunities where owner_key = $1 and source = $2 and source_id = $3",
    [ownerKey, item.source, item.sourceId],
  );
  if (existing[0]) {
    await sql(
      `update opportunities set
         title = $3, category = $4, link = $5, deadline = $6, pay_or_cost = $7, ph_payout_method = $8,
         summary = $9, location_text = $10, employment_text = $11, open_to_ph = $12, payout_ok = $13,
         zero_cost = $14, part_time_friendly = $15, ai_risk = $16, needs_review = $17, review_reasons = $18,
         posted_at = $19, updated_at = now()
       where owner_key = $1 and id = $2`,
      [
        ownerKey,
        existing[0].id,
        item.title,
        item.category,
        link,
        item.deadline,
        item.payOrCost,
        decision.phPayoutMethod,
        item.summary,
        item.locationText,
        item.employmentText,
        decision.openToPh,
        decision.payoutOk,
        decision.zeroCost,
        decision.partTimeFriendly,
        decision.aiRisk,
        decision.needsReview,
        decision.reasons.join("; "),
        item.postedAt,
      ],
    );
    return "updated";
  }
  await sql(
    `insert into opportunities (
       id, owner_key, title, category, link, deadline, pay_or_cost, ph_payout_method, status, notes,
       source, source_id, summary, location_text, employment_text, open_to_ph, payout_ok, zero_cost,
       part_time_friendly, ai_risk, needs_review, review_reasons, posted_at
     ) values (
       $1,$2,$3,$4,$5,$6,$7,$8,'not_started','',$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
     )`,
    [
      randomUUID(),
      ownerKey,
      item.title,
      item.category,
      link,
      item.deadline,
      item.payOrCost,
      decision.phPayoutMethod,
      item.source,
      item.sourceId,
      item.summary,
      item.locationText,
      item.employmentText,
      decision.openToPh,
      decision.payoutOk,
      decision.zeroCost,
      decision.partTimeFriendly,
      decision.aiRisk,
      decision.needsReview,
      decision.reasons.join("; "),
      item.postedAt,
    ],
  );
  return "added";
}

export async function refreshOpportunities(ownerKey: string): Promise<{ added: number; archived: number; report: SourceReport[] }> {
  const { items, report } = await fetchAllSources();
  let added = 0;
  const keptBySource = new Map<string, number>();
  const keptKeys = new Set<string>();
  for (const item of items) {
    const result = await upsertFetched(ownerKey, item);
    if (result === "added") added += 1;
    if (result !== "skipped") {
      keptBySource.set(item.source, (keptBySource.get(item.source) ?? 0) + 1);
      keptKeys.add(`${item.source}::${item.sourceId}`);
    }
  }
  const successfulSources = new Set(report.filter((entry) => entry.ok).map((entry) => entry.id));
  const stored = await sql<OpportunityRow>(
    "select * from opportunities where owner_key = $1 and archived = false and source <> 'manual'",
    [ownerKey],
  );
  for (const row of stored) {
    const decision = evaluateOpportunity({
      source: row.source,
      sourceId: row.source_id,
      title: row.title,
      category: row.category,
      link: row.link,
      deadline: asDate(row.deadline),
      payOrCost: row.pay_or_cost,
      payoutText: `${row.pay_or_cost} ${row.ph_payout_method} ${row.summary}`,
      locationText: row.location_text,
      employmentText: row.employment_text,
      summary: row.summary,
      postedAt: asDate(row.posted_at),
    });
    const missingFromLatestFetch = successfulSources.has(row.source) && !keptKeys.has(`${row.source}::${row.source_id}`);
    if (!decision.keep || missingFromLatestFetch) {
      await sql(
        "update opportunities set archived = true, archived_reason = $3, updated_at = now() where id = $1 and owner_key = $2",
        [row.id, ownerKey, "No longer matches standing filters"],
      );
    }
  }
  const archived = await archiveExpired(ownerKey);
  const fullReport = report.map((entry) => ({ ...entry, kept: keptBySource.get(entry.id) ?? 0 }));
  await sql(
    `insert into fetch_runs (id, owner_key, finished_at, added_count, archived_count, source_report)
     values ($1, $2, now(), $3, $4, $5::jsonb)`,
    [randomUUID(), ownerKey, added, archived, JSON.stringify(fullReport)],
  );
  return { added, archived, report: fullReport };
}

export async function lastFetch(ownerKey: string): Promise<{ finishedAt: string | null; report: SourceReport[] }> {
  const rows = await sql<{ finished_at: string | Date | null; source_report: SourceReport[] | string }>(
    "select finished_at, source_report from fetch_runs where owner_key = $1 order by started_at desc limit 1",
    [ownerKey],
  );
  const row = rows[0];
  if (!row) return { finishedAt: null, report: [] };
  const report = typeof row.source_report === "string" ? (JSON.parse(row.source_report) as SourceReport[]) : row.source_report;
  return { finishedAt: row.finished_at ? asIso(row.finished_at) : null, report };
}

export async function createManualOpportunity(
  ownerKey: string,
  input: {
    title: string;
    category: string;
    link: string;
    deadline: string | null;
    payOrCost: string;
    phPayoutMethod: string;
    notes: string;
  },
): Promise<Opportunity> {
  if (!CATEGORIES.includes(input.category as Category)) throw new Error("Unknown category");
  const link = safeHttpUrl(input.link);
  if (!link) throw new Error("Link must be an http or https URL");
  const raw: RawOpportunity = {
    source: "manual",
    sourceId: randomUUID(),
    title: input.title.trim(),
    category: input.category as Category,
    link,
    deadline: input.deadline,
    payOrCost: input.payOrCost,
    payoutText: input.phPayoutMethod,
    locationText: "Philippines",
    employmentText: "Part-time",
    summary: input.notes,
    postedAt: manilaToday(),
  };
  if (!raw.title) throw new Error("Title is required");
  const decision = evaluateOpportunity(raw);
  const id = randomUUID();
  await sql(
    `insert into opportunities (
       id, owner_key, title, category, link, deadline, pay_or_cost, ph_payout_method, status, notes,
       source, source_id, summary, location_text, employment_text, open_to_ph, payout_ok, zero_cost,
       part_time_friendly, ai_risk, needs_review, review_reasons, posted_at
     ) values (
       $1,$2,$3,$4,$5,$6,$7,$8,'not_started',$9,'manual',$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21
     )`,
    [
      id,
      ownerKey,
      raw.title,
      raw.category,
      link,
      raw.deadline,
      raw.payOrCost,
      input.phPayoutMethod || decision.phPayoutMethod,
      input.notes,
      raw.sourceId,
      raw.summary,
      raw.locationText,
      raw.employmentText,
      true,
      Boolean(input.phPayoutMethod) || decision.payoutOk,
      decision.zeroCost,
      true,
      decision.aiRisk,
      decision.needsReview,
      decision.reasons.join("; "),
      raw.postedAt,
    ],
  );
  const rows = await sql<OpportunityRow>("select * from opportunities where id = $1 and owner_key = $2", [id, ownerKey]);
  return mapOpportunity(rows[0]);
}

export async function updateOpportunity(
  ownerKey: string,
  id: string,
  patch: { status?: string; notes?: string; archived?: boolean },
): Promise<Opportunity | null> {
  const current = await sql<OpportunityRow>("select * from opportunities where id = $1 and owner_key = $2", [id, ownerKey]);
  if (!current[0]) return null;
  const status = patch.status && STATUSES.includes(patch.status as OpportunityStatus) ? patch.status : current[0].status;
  const notes = patch.notes ?? current[0].notes;
  const archived = patch.archived ?? current[0].archived;
  await sql(
    "update opportunities set status = $3, notes = $4, archived = $5, updated_at = now() where id = $1 and owner_key = $2",
    [id, ownerKey, status, notes, archived],
  );
  const rows = await sql<OpportunityRow>("select * from opportunities where id = $1 and owner_key = $2", [id, ownerKey]);
  return mapOpportunity(rows[0]);
}

export async function addEarning(
  ownerKey: string,
  input: { earnedOn: string; source: string; amount: number; currency: string; platform: string; notes: string },
): Promise<Earning> {
  if (!input.source.trim()) throw new Error("Source is required");
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error("Amount must be greater than zero");
  const rates = await phpRates();
  const converted = convertToPhp(input.amount, input.currency, rates);
  const id = randomUUID();
  await sql(
    `insert into earnings (id, owner_key, earned_on, source, amount, currency, platform, amount_php, fx_rate, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [
      id,
      ownerKey,
      input.earnedOn,
      input.source.trim(),
      input.amount,
      input.currency.trim().toUpperCase(),
      input.platform.trim(),
      converted.amountPhp,
      converted.rate,
      input.notes.trim(),
    ],
  );
  const rows = await sql<EarningRow>("select * from earnings where id = $1 and owner_key = $2", [id, ownerKey]);
  return mapEarning(rows[0]);
}

export async function deleteEarning(ownerKey: string, id: string): Promise<boolean> {
  const rows = await sql<{ id: string }>("delete from earnings where id = $1 and owner_key = $2 returning id", [id, ownerKey]);
  return rows.length > 0;
}
