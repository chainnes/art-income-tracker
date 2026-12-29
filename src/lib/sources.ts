import {
  curatedPrograms,
  parseFreeTenderRss,
  parseGrantsGov,
  parseHimalayasJobs,
  parseIndieBridgeAtom,
  parseJobicyJobs,
  parseOnlyHiringRss,
  parseRemoteOkJobs,
  parseRemotiveJobs,
  parseWorkingNomadsJobs,
  parseWwrRss,
} from "./parsers";
import type { RawOpportunity, SourceReport } from "./types";

export type SourceDef = {
  id: string;
  name: string;
  homepage: string;
  terms: string;
  fetch: () => Promise<RawOpportunity[]>;
};

const USER_AGENT = "ArtIncomeTracker/1.0 (personal opportunity digest; +https://github.com/chainnes/art-income-tracker)";

async function getText(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "user-agent": USER_AGENT, accept: "application/json, application/rss+xml, application/atom+xml, text/xml, */*" },
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function getJson(url: string): Promise<unknown> {
  return JSON.parse(await getText(url));
}

async function postJson(url: string, body: unknown): Promise<unknown> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "user-agent": USER_AGENT, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export const SOURCES: SourceDef[] = [
  {
    id: "onlyhiring",
    name: "Only Hiring",
    homepage: "https://onlyhiring.hassandev.me/",
    terms: "Public RSS feeds documented for reuse; applications stay on the original post.",
    fetch: async () => {
      const feeds: Array<[string, "art_design" | "voice_music" | "songwriting"]> = [
        ["https://onlyhiring.hassandev.me/feed.xml?role=art_illustration", "art_design"],
        ["https://onlyhiring.hassandev.me/feed.xml?role=design", "art_design"],
        ["https://onlyhiring.hassandev.me/feed.xml?role=audio_music_voice", "voice_music"],
        ["https://onlyhiring.hassandev.me/feed.xml?role=video_animation", "art_design"],
        ["https://onlyhiring.hassandev.me/feed.xml?role=writing_content", "songwriting"],
      ];
      const batches = [];
      for (const [url, fallback] of feeds) batches.push(parseOnlyHiringRss(await getText(url), fallback));
      return batches.flat();
    },
  },
  {
    id: "jobicy",
    name: "Jobicy",
    homepage: "https://jobicy.com/",
    terms: "Public jobs API; credit Jobicy and keep the Jobicy listing URL.",
    fetch: async () => {
      const urls = [
        "https://jobicy.com/api/jobs?count=50&geo=philippines&industry=design-multimedia",
        "https://jobicy.com/api/jobs?count=50&geo=philippines&industry=web-app-design",
        "https://jobicy.com/api/jobs?count=50&geo=philippines&industry=copywriting",
      ];
      const batches = [];
      for (const url of urls) batches.push(parseJobicyJobs(await getJson(url)));
      return batches.flat();
    },
  },
  {
    id: "himalayas",
    name: "Himalayas",
    homepage: "https://himalayas.app/",
    terms: "Public remote jobs API; credit Himalayas and use the provided application link.",
    fetch: async () => {
      const queries = ["designer", "illustrator", "voice", "songwriter", "video editor"];
      const batches = [];
      for (const q of queries) {
        const url = `https://himalayas.app/jobs/api/search?q=${encodeURIComponent(q)}&country=PH&sort=recent&ai_training=hide`;
        batches.push(parseHimalayasJobs(await getJson(url)));
      }
      return batches.flat();
    },
  },
  {
    id: "remotive",
    name: "Remotive",
    homepage: "https://remotive.com/",
    terms: "Public API; one request per run, credit Remotive, link back to Remotive.",
    fetch: async () => parseRemotiveJobs(await getJson("https://remotive.com/api/remote-jobs")),
  },
  {
    id: "weworkremotely",
    name: "We Work Remotely",
    homepage: "https://weworkremotely.com/",
    terms: "Public RSS; attribute links back to We Work Remotely. HTML pages are not scraped.",
    fetch: async () => {
      const design = parseWwrRss(await getText("https://weworkremotely.com/categories/remote-design-jobs.rss"));
      const other = parseWwrRss(await getText("https://weworkremotely.com/categories/all-other-remote-jobs.rss"));
      return [...design, ...other];
    },
  },
  {
    id: "workingnomads",
    name: "Working Nomads",
    homepage: "https://www.workingnomads.com/",
    terms: "Public exposed jobs JSON used as a listing feed; link back to the original URL.",
    fetch: async () => parseWorkingNomadsJobs(await getJson("https://www.workingnomads.com/api/exposed_jobs/")),
  },
  {
    id: "remoteok",
    name: "Remote OK",
    homepage: "https://remoteok.com/",
    terms: "Public API; link back to Remote OK and name it as the source.",
    fetch: async () => parseRemoteOkJobs(await getJson("https://remoteok.com/api")),
  },
  {
    id: "indiebridge",
    name: "IndieBridge",
    homepage: "https://indiebridge.pages.dev/",
    terms: "Public Atom feed of open calls; confirm eligibility on the official page.",
    fetch: async () => parseIndieBridgeAtom(await getText("https://indiebridge.pages.dev/feed.xml")),
  },
  {
    id: "freetender",
    name: "FreeTender",
    homepage: "https://freetender.net/",
    terms: "Public RSS for Philippines grants; credit FreeTender and poll gently.",
    fetch: async () => parseFreeTenderRss(await getText("https://freetender.net/feed.xml?country=PH&grants=1")),
  },
  {
    id: "grantsgov",
    name: "Grants.gov",
    homepage: "https://www.grants.gov/",
    terms: "Public search2 API, no key required. Most arts grants are US-only and are filtered out unless open more widely.",
    fetch: async () =>
      parseGrantsGov(
        await postJson("https://api.grants.gov/v1/api/search2", {
          rows: 25,
          keyword: "arts",
          oppStatuses: "posted",
          fundingCategories: "AR",
        }),
      ),
  },
  {
    id: "curated",
    name: "Standing creator programs",
    homepage: "https://ko-fi.com/",
    terms: "Hand-maintained list of platforms, not scraped pages.",
    fetch: async () => curatedPrograms(),
  },
];

export async function fetchAllSources(): Promise<{ items: RawOpportunity[]; report: SourceReport[] }> {
  const items: RawOpportunity[] = [];
  const report: SourceReport[] = [];
  for (const source of SOURCES) {
    try {
      const fetched = await source.fetch();
      items.push(...fetched);
      report.push({ id: source.id, name: source.name, ok: true, fetched: fetched.length, kept: 0 });
    } catch (error) {
      report.push({
        id: source.id,
        name: source.name,
        ok: false,
        fetched: 0,
        kept: 0,
        error: error instanceof Error ? error.message : "Fetch failed",
      });
    }
  }
  return { items, report };
}
