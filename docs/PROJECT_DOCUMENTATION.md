# Art Income Tracker — project documentation

This note is for Chai. It explains how the app is built, how data moves, and how to change it later.

## What the system does

The app is a private notebook for art income. It looks for public opportunities, keeps the ones that match your standing rules, lets you add anything a feed missed, and records money you actually receive.

It is meant for a Philippines-based creative practice: commissions, voice and music work, songwriting, Manila theater, creator platforms, donations, contests, and grants.

## System design

There are four parts:

1. **The web app.** Pages for Home, Opportunities, Earnings, Digest, and Settings.
2. **The database.** Opportunities, earnings, settings, fetch history, and exchange rates.
3. **The fetchers.** Small readers for public APIs and RSS feeds.
4. **The digest job.** A GitHub Actions workflow that fetches listings and emails you if mail secrets exist.

The published app is private. Grok Bot sign-in decides who can open it. The app does not have its own login page.

## Data flow

1. You open the app. The server reads your signed-in identity and loads only your rows.
2. You click **Fetch new items**.
3. Each source is requested once. If one source fails, the others still run.
4. Each listing is converted into the same fields: title, category, link, deadline, pay, location, and summary.
5. Standing filters run:
   - drop AI-training and voice-cloning work
   - drop listings closed to the Philippines
   - drop payout methods that cannot reach the Philippines
   - drop fee-to-start listings
   - drop full-time-only roles
6. New items are saved as **Not started**. Existing items keep your status and notes.
7. Items past their deadline, or older than 60 days with no deadline, are archived.
8. Earnings are stored with the original currency and a PHP conversion.
9. The digest page renders new items, this week's deadlines, and this month's earnings.

The scheduled email uses the same fetchers and filters. It cannot read the private app database, so the automatic email focuses on newly fetched opportunities. Log and review earnings in the app; the digest preview includes them.

## Beginner-friendly code walkthrough

### `src/lib/sources.ts`

This file is the address book of public sources. Each source has a name, a homepage, a terms note, and a `fetch` function. `fetchAllSources` calls them one by one and records success or failure.

### `src/lib/parsers.ts`

Each parser understands one source's shape. `parseOnlyHiringJobs` reads the Only Hiring JSON. `parseWwrRss` reads We Work Remotely RSS. Parsers throw away empty titles and non-creative jobs.

### `src/lib/filters.ts`

This is the rulebook. `evaluateOpportunity` looks at the listing text and returns whether to keep it. `isExpired` archives old items.

### `src/lib/repo.ts`

This is the database helper. It saves fetched items, manual items, status changes, and earnings. Every query uses parameters such as `$1` and `$2`.

### `src/app/api/...`

These routes are the app's back door for the pages. Each route first checks identity, then reads or writes your data.

### `src/app/opportunities/page.tsx`

This page shows the tracker, the add form, and the fetch button.

### `scripts/send-digest.ts`

This is what GitHub Actions runs. It skips on non-Sunday unless the frequency is daily, prints a digest in dry-run mode, and skips sending when secrets are missing.

## How to add a new source

1. Confirm the site offers a public API or RSS feed and that its terms allow automated reading.
2. Save a small sample response in `tests/fixtures/`.
3. Add a parser in `src/lib/parsers.ts`.
4. Add the source to `SOURCES` in `src/lib/sources.ts`.
5. Add a parser test in `tests/parsers.test.ts`.
6. Run `npm test`.
7. Fetch from the Opportunities page and confirm the new items look right.

Do not add a scraper for a site that forbids automated access. Add those leads by hand instead.

## How to explain it to clients

You can say:

> I use a private tracker for art income. It watches public gig, grant, and contest feeds, keeps only work that is open to the Philippines and payable here, and ignores anything that wants AI training or voice cloning. I still review every lead myself before I apply. When a project pays, I log the amount so I can see monthly totals in pesos.

That explanation is enough for a client. You do not need to share the repository or the email secrets.

## Limits

- No free feed covers every Manila audition or private commission.
- A listing can be wrong or already filled. Open the original link before applying.
- Exchange rates are daily public rates, not the exact rate your bank used.
- The scheduled email stays quiet until Gmail secrets are added.
