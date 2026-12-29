export const CATEGORIES = [
  "art_design",
  "voice_music",
  "songwriting",
  "theater",
  "creator_platform",
  "affiliate_donation",
  "contest_grant",
] as const;

export type Category = (typeof CATEGORIES)[number];

export const STATUSES = ["not_started", "applied", "done", "skipped"] as const;
export type OpportunityStatus = (typeof STATUSES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  art_design: "Art and design gigs",
  voice_music: "Voice, singing, and audio",
  songwriting: "Songwriting and production",
  theater: "Theater auditions and workshops",
  creator_platform: "Creator platforms",
  affiliate_donation: "Affiliate and donations",
  contest_grant: "Contests and grants",
};

export const STATUS_LABELS: Record<OpportunityStatus, string> = {
  not_started: "Not started",
  applied: "Applied",
  done: "Done",
  skipped: "Skipped",
};

export type RawOpportunity = {
  source: string;
  sourceId: string;
  title: string;
  category: Category;
  link: string;
  deadline: string | null;
  payOrCost: string;
  payoutText: string;
  locationText: string;
  employmentText: string;
  summary: string;
  postedAt: string | null;
};

export type FilterDecision = {
  keep: boolean;
  needsReview: boolean;
  reasons: string[];
  openToPh: boolean;
  payoutOk: boolean;
  zeroCost: boolean;
  partTimeFriendly: boolean;
  aiRisk: boolean;
  phPayoutMethod: string;
};

export type Opportunity = {
  id: string;
  title: string;
  category: Category;
  link: string;
  deadline: string | null;
  payOrCost: string;
  phPayoutMethod: string;
  status: OpportunityStatus;
  notes: string;
  source: string;
  sourceId: string;
  summary: string;
  locationText: string;
  employmentText: string;
  openToPh: boolean;
  payoutOk: boolean;
  zeroCost: boolean;
  partTimeFriendly: boolean;
  aiRisk: boolean;
  needsReview: boolean;
  reviewReasons: string;
  archived: boolean;
  archivedReason: string;
  postedAt: string | null;
  firstSeenAt: string;
  updatedAt: string;
};

export type Earning = {
  id: string;
  earnedOn: string;
  source: string;
  amount: number;
  currency: string;
  platform: string;
  amountPhp: number;
  fxRate: number;
  notes: string;
};

export type SourceReport = {
  id: string;
  name: string;
  ok: boolean;
  fetched: number;
  kept: number;
  error?: string;
};
