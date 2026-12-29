import { inferCategory, isCreativeListing } from "./categories";
import { clip, parseLooseDate, stripHtml, unixToDate } from "./text";
import type { Category, RawOpportunity } from "./types";
import { parseAtomEntries, parseRssItems } from "./xml";

function base(partial: RawOpportunity): RawOpportunity | null {
  if (!partial.title.trim() || !partial.link.trim()) return null;
  return {
    ...partial,
    title: clip(stripHtml(partial.title), 180),
    summary: clip(stripHtml(partial.summary), 500),
    payOrCost: clip(stripHtml(partial.payOrCost), 160),
    payoutText: clip(stripHtml(partial.payoutText), 200),
    locationText: clip(stripHtml(partial.locationText), 200),
    employmentText: clip(stripHtml(partial.employmentText), 120),
  };
}

export function parseOnlyHiringJobs(payload: unknown): RawOpportunity[] {
  const jobs = Array.isArray((payload as { jobs?: unknown }).jobs) ? (payload as { jobs: Array<Record<string, unknown>> }).jobs : [];
  const roles = new Set(["art_illustration", "design", "audio_music_voice", "writing_content", "video_animation", "game_development"]);
  const out: RawOpportunity[] = [];
  for (const job of jobs) {
    if (job.expired || job.filled || job.adult) continue;
    const scam = job.scam as { score?: number } | undefined;
    if ((scam?.score ?? 0) >= 0.6) continue;
    const role = String(job.role ?? "");
    const title = String(job.title ?? "");
    const summary = String(job.summary ?? "");
    if (!roles.has(role)) continue;
    if (role === "game_development" && !isCreativeListing(title, summary)) continue;
    if (role === "writing_content" && !/song|lyric|script|copy|voice|music/i.test(`${title} ${summary}`)) continue;
    const pay = job.pay as { text?: string } | undefined;
    const location = [job.location, job.where, job.remoteScope, Array.isArray(job.remoteRegions) ? job.remoteRegions.join(", ") : ""]
      .filter(Boolean)
      .join(" · ");
    const item = base({
      source: "onlyhiring",
      sourceId: String(job.id ?? ""),
      title,
      category: inferCategory(title, `${role} ${summary}`, role === "audio_music_voice" ? "voice_music" : "art_design"),
      link: String(job.url ?? job.redditUrl ?? ""),
      deadline: null,
      payOrCost: String(pay?.text ?? "Pay not listed"),
      payoutText: `${pay?.text ?? ""} ${summary}`,
      locationText: location || "Remote / unlisted",
      employmentText: String(job.employmentType ?? ""),
      summary,
      postedAt: parseLooseDate(String(job.postedAt ?? "")),
    });
    if (item) out.push(item);
  }
  return out;
}

export function parseOnlyHiringRss(xml: string, fallback: Category = "art_design"): RawOpportunity[] {
  return parseRssItems(xml).flatMap((item) => {
    const title = item.title.replace(/\s+\(r\/[^)]+\)\s*$/, "");
    const summary = item.description;
    const payMatch = summary.match(/^([^.]{0,80})\./);
    const parsed = base({
      source: "onlyhiring",
      sourceId: item.guid || item.link,
      title,
      category: inferCategory(title, summary, fallback),
      link: item.link,
      deadline: null,
      payOrCost: payMatch ? payMatch[1] : "Pay not listed",
      payoutText: summary,
      locationText: "Remote / unlisted",
      employmentText: "Freelance",
      summary,
      postedAt: parseLooseDate(item.pubDate),
    });
    return parsed ? [parsed] : [];
  });
}

export function parseJobicyJobs(payload: unknown): RawOpportunity[] {
  const jobs = Array.isArray((payload as { jobs?: unknown }).jobs) ? (payload as { jobs: Array<Record<string, unknown>> }).jobs : [];
  return jobs.flatMap((job) => {
    const title = String(job.jobTitle ?? "");
    const excerpt = String(job.jobExcerpt ?? job.jobDescription ?? "");
    const industry = Array.isArray(job.jobIndustry) ? job.jobIndustry.join(", ") : String(job.jobIndustry ?? "");
    if (!isCreativeListing(title) && !/design|art|writ|voice|music|video/i.test(`${title} ${industry}`)) return [];
    const salary =
      job.salaryMin || job.salaryMax
        ? `${job.salaryCurrency ?? ""} ${job.salaryMin ?? ""}${job.salaryMax ? `–${job.salaryMax}` : ""}`.trim()
        : "Pay not listed";
    const item = base({
      source: "jobicy",
      sourceId: String(job.id ?? ""),
      title,
      category: inferCategory(title, `${industry} ${excerpt}`),
      link: String(job.url ?? ""),
      deadline: parseLooseDate(String(job.expiryDate ?? "")),
      payOrCost: salary,
      payoutText: excerpt,
      locationText: String(job.jobGeo ?? ""),
      employmentText: Array.isArray(job.jobType) ? job.jobType.join(", ") : String(job.jobType ?? ""),
      summary: excerpt,
      postedAt: parseLooseDate(String(job.pubDate ?? "")),
    });
    return item ? [item] : [];
  });
}

export function parseHimalayasJobs(payload: unknown, source = "himalayas"): RawOpportunity[] {
  const jobs = Array.isArray((payload as { jobs?: unknown }).jobs) ? (payload as { jobs: Array<Record<string, unknown>> }).jobs : [];
  return jobs.flatMap((job) => {
    const title = String(job.title ?? "");
    const excerpt = String(job.excerpt ?? job.description ?? "");
    const categories = Array.isArray(job.categories) ? job.categories.join(", ") : "";
    if (!isCreativeListing(title, categories)) return [];
    const locations = Array.isArray(job.locationRestrictions) ? job.locationRestrictions.join(", ") : "";
    const salary =
      job.minSalary || job.maxSalary
        ? `${job.currency ?? ""} ${job.minSalary ?? ""}${job.maxSalary ? `–${job.maxSalary}` : ""} ${job.salaryPeriod ?? ""}`.trim()
        : "Pay not listed";
    const item = base({
      source,
      sourceId: String(job.guid ?? job.applicationLink ?? title),
      title,
      category: inferCategory(title, `${categories} ${excerpt}`),
      link: String(job.applicationLink ?? job.guid ?? ""),
      deadline: unixToDate(job.expiryDate as number | string | null),
      payOrCost: salary,
      payoutText: excerpt,
      locationText: locations || "Worldwide",
      employmentText: String(job.employmentType ?? ""),
      summary: excerpt,
      postedAt: unixToDate(job.pubDate as number | string | null),
    });
    return item ? [item] : [];
  });
}

export function parseRemotiveJobs(payload: unknown): RawOpportunity[] {
  const jobs = Array.isArray((payload as { jobs?: unknown }).jobs) ? (payload as { jobs: Array<Record<string, unknown>> }).jobs : [];
  return jobs.flatMap((job) => {
    const title = String(job.title ?? "");
    const category = String(job.category ?? "");
    const description = String(job.description ?? "");
    if (!/design|writing|art|voice|music/i.test(`${category} ${title}`) && !isCreativeListing(title)) return [];
    const item = base({
      source: "remotive",
      sourceId: String(job.id ?? ""),
      title,
      category: inferCategory(title, `${category} ${description}`),
      link: String(job.url ?? ""),
      deadline: null,
      payOrCost: String(job.salary || "Pay not listed"),
      payoutText: description,
      locationText: String(job.candidate_required_location ?? ""),
      employmentText: String(job.job_type ?? ""),
      summary: description,
      postedAt: parseLooseDate(String(job.publication_date ?? "")),
    });
    return item ? [item] : [];
  });
}

export function parseWorkingNomadsJobs(payload: unknown): RawOpportunity[] {
  const jobs = Array.isArray(payload) ? (payload as Array<Record<string, unknown>>) : [];
  return jobs.flatMap((job) => {
    const title = String(job.title ?? "");
    const category = String(job.category_name ?? "");
    const description = String(job.description ?? "");
    const tags = String(job.tags ?? "");
    if (!/design|writing/i.test(category) && !isCreativeListing(title)) return [];
    const item = base({
      source: "workingnomads",
      sourceId: String(job.url ?? title),
      title,
      category: inferCategory(title, `${category} ${tags} ${description}`),
      link: String(job.url ?? ""),
      deadline: null,
      payOrCost: "Pay not listed",
      payoutText: description,
      locationText: String(job.location ?? ""),
      employmentText: category,
      summary: description,
      postedAt: parseLooseDate(String(job.pub_date ?? "")),
    });
    return item ? [item] : [];
  });
}

export function parseRemoteOkJobs(payload: unknown): RawOpportunity[] {
  const rows = Array.isArray(payload) ? (payload as Array<Record<string, unknown>>) : [];
  return rows.slice(1).flatMap((job) => {
    const title = String(job.position ?? "");
    const tags = Array.isArray(job.tags) ? job.tags.join(", ") : "";
    const description = String(job.description ?? "");
    if (!isCreativeListing(title)) return [];
    const salary =
      job.salary_min || job.salary_max ? `USD ${job.salary_min ?? ""}${job.salary_max ? `–${job.salary_max}` : ""}` : "Pay not listed";
    const item = base({
      source: "remoteok",
      sourceId: String(job.id ?? job.slug ?? ""),
      title,
      category: inferCategory(title, `${tags} ${description}`),
      link: String(job.url ?? job.apply_url ?? ""),
      deadline: null,
      payOrCost: salary,
      payoutText: description,
      locationText: String(job.location ?? ""),
      employmentText: tags,
      summary: description,
      postedAt: parseLooseDate(String(job.date ?? "")),
    });
    return item ? [item] : [];
  });
}

export function parseWwrRss(xml: string, source = "weworkremotely"): RawOpportunity[] {
  return parseRssItems(xml).flatMap((item) => {
    const title = item.title;
    const description = item.description;
    if (!isCreativeListing(title, `${item.category} ${item.skills}`)) return [];
    const parsed = base({
      source,
      sourceId: item.guid || item.link,
      title,
      category: inferCategory(title, `${item.category} ${item.skills} ${description}`),
      link: item.link,
      deadline: null,
      payOrCost: "Pay not listed",
      payoutText: description,
      locationText: [item.region, item.country].filter(Boolean).join(" · "),
      employmentText: item.type,
      summary: description,
      postedAt: parseLooseDate(item.pubDate),
    });
    return parsed ? [parsed] : [];
  });
}

export function parseIndieBridgeAtom(xml: string): RawOpportunity[] {
  return parseAtomEntries(xml).flatMap((item) => {
    const title = item.title;
    const summary = item.description;
    const text = `${title} ${summary}`.toLowerCase();
    if (!isCreativeListing(title, summary) && !/art|music|manga|literary|design|film|photo/i.test(text)) return [];
    if (!/philippines|worldwide|international|asia|open to/.test(text)) return [];
    const deadlineMatch = `${title} ${summary}`.match(/20\d{2}-\d{2}-\d{2}/);
    const parsed = base({
      source: "indiebridge",
      sourceId: item.guid || item.link,
      title,
      category: "contest_grant",
      link: item.link,
      deadline: deadlineMatch ? deadlineMatch[0] : null,
      payOrCost: "Check the official call",
      payoutText: summary,
      locationText: summary,
      employmentText: "Contest or open call",
      summary,
      postedAt: parseLooseDate(item.pubDate),
    });
    return parsed ? [parsed] : [];
  });
}

export function parseFreeTenderRss(xml: string): RawOpportunity[] {
  return parseRssItems(xml).flatMap((item) => {
    const text = `${item.title} ${item.description}`;
    if (!/art|culture|creative|music|film|theater|theatre|design|heritage|literary/i.test(text)) return [];
    const closes = item.description.match(/Closes\s+(\d{1,2}\s+\w+\s+20\d{2})/i);
    const parsed = base({
      source: "freetender",
      sourceId: item.guid || item.link,
      title: item.title,
      category: "contest_grant",
      link: item.link,
      deadline: closes ? parseLooseDate(closes[1]) : null,
      payOrCost: "Grant or call; confirm award",
      payoutText: item.description,
      locationText: item.description.includes("Philippines") ? "Philippines" : item.description,
      employmentText: "Grant or open call",
      summary: item.description,
      postedAt: parseLooseDate(item.pubDate),
    });
    return parsed ? [parsed] : [];
  });
}

export function parseGrantsGov(payload: unknown): RawOpportunity[] {
  const hits = Array.isArray((payload as { data?: { oppHits?: unknown } }).data?.oppHits)
    ? ((payload as { data: { oppHits: Array<Record<string, unknown>> } }).data.oppHits)
    : [];
  return hits.flatMap((hit) => {
    const title = String(hit.title ?? "");
    const parsed = base({
      source: "grantsgov",
      sourceId: String(hit.id ?? hit.number ?? ""),
      title,
      category: "contest_grant" as Category,
      link: `https://www.grants.gov/search-results-detail/${hit.id}`,
      deadline: parseLooseDate(String(hit.closeDate ?? "")),
      payOrCost: "US federal grant; check eligibility",
      payoutText: String(hit.agencyName ?? ""),
      locationText: "United States federal opportunity",
      employmentText: "Grant",
      summary: `${hit.agencyName ?? "Grants.gov"} · ${hit.number ?? ""}`.trim(),
      postedAt: parseLooseDate(String(hit.openDate ?? "")),
    });
    return parsed ? [parsed] : [];
  });
}

export function curatedPrograms(): RawOpportunity[] {
  return [
    {
      source: "curated",
      sourceId: "kofi",
      title: "Ko-fi tips, commissions, and memberships",
      category: "creator_platform",
      link: "https://ko-fi.com/",
      deadline: null,
      payOrCost: "₱0 to start; Ko-fi fees apply to payments",
      payoutText: "PayPal and card payouts; confirm Philippines availability in Ko-fi settings",
      locationText: "Worldwide creator platform",
      employmentText: "Part-time creator income",
      summary: "Standing creator platform for tips, shop commissions, and memberships. Confirm payout setup before relying on it.",
      postedAt: null,
    },
    {
      source: "curated",
      sourceId: "paypal-donations",
      title: "PayPal donations and commission invoices",
      category: "affiliate_donation",
      link: "https://www.paypal.com/ph/home",
      deadline: null,
      payOrCost: "₱0 to start",
      payoutText: "PayPal, withdrawable to a Philippine bank",
      locationText: "Philippines",
      employmentText: "Part-time",
      summary: "Use PayPal.me or invoices for commissions and supporter donations, then withdraw to a local bank.",
      postedAt: null,
    },
    {
      source: "curated",
      sourceId: "gcash-commissions",
      title: "GCash commission payments",
      category: "affiliate_donation",
      link: "https://www.gcash.com/",
      deadline: null,
      payOrCost: "₱0 to start",
      payoutText: "GCash",
      locationText: "Philippines",
      employmentText: "Part-time",
      summary: "Local payout rail for Philippine clients who pay commissions by GCash.",
      postedAt: null,
    },
  ];
}
