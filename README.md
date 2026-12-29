# Art Income Tracker

A private web app for tracking art income opportunities and the money those projects actually pay. It collects listings from free public feeds, keeps the ones that fit a Philippines-based part-time practice, logs earnings in PHP, and can email a digest.

The default setup costs **$0**. Keep this repository **private**.

## Features

- Opportunity tracker with categories: art and design gigs, voice and audio, songwriting, Manila theater, creator platforms, affiliate and donation programs, contests and grants
- Each item stores title, category, link, deadline, pay or cost, PH payout method, status (Not started / Applied / Done / Skipped), and notes
- Manual add, plus automatic fetch from public APIs and RSS feeds
- Standing filters: open to the Philippines, payable to the Philippines, ₱0 to start, part-time friendly, and no AI-training or voice-cloning terms
- Expired items archive automatically
- Earnings log with monthly PHP totals and a simple chart
- Digest preview, plus a scheduled email that skips until mail secrets exist

## Architecture

```mermaid
flowchart TD
    A[Owner opens the private app] --> B[Next.js pages and API routes]
    B --> C[Grok Bot identity check]
    B --> D[(Postgres or local PGlite)]
    E[Fetch new items] --> F[Public APIs and RSS feeds]
    F --> G[Normalize listings]
    G --> H[Standing filters]
    H --> D
    D --> I[Archive expired items]
    D --> J[Earnings totals and chart]
    D --> K[Digest preview]
    L[GitHub Actions 20:00 PHT] --> M[Fetch and filter sources]
    M --> N{Email secrets set?}
    N -->|No| O[Skip and exit cleanly]
    N -->|Yes| P[Send digest by Gmail SMTP or Resend]
```

## Tech stack

| Layer | Choice |
| --- | --- |
| App | Next.js, React, TypeScript |
| Database | Postgres when published; PGlite locally |
| Identity | Grok Bot sign-in via the generated `cursor/identity.js` helper |
| Fetching | Public JSON APIs and RSS/Atom feeds |
| Email | Gmail SMTP app password; Resend optional |
| Schedule | GitHub Actions |
| FX | Frankfurter public rates, with a fallback table |

## Setup

1. Use Node.js 20 or newer.
2. Clone this private repository.
3. Run `npm install`.
4. Run `npm run dev` and open `http://127.0.0.1:3000`.
5. Click **Fetch new items** on the Opportunities page.
6. Add earnings on the Earnings page.

Local data lives in `.pglite/` and is not committed. The published app uses its own Postgres database.

## Turn on email

The digest workflow runs every day at about 8:00 PM Philippine Time and sends on Sunday unless you set the frequency to daily. It exits successfully without sending until these GitHub Actions secrets exist:

- `GMAIL_ADDRESS` — the Gmail account that sends the digest
- `GMAIL_APP_PASSWORD` — a Google app password, not the normal Gmail password
- `DIGEST_TO` — the inbox that should receive the digest

Optional:

- `RESEND_API_KEY` and `DIGEST_FROM` — used only when Gmail secrets are absent
- Repository variable `DIGEST_FREQUENCY` — `weekly` (default) or `daily`

### Make a Gmail app password

1. Turn on 2-Step Verification for the Google account.
2. Open [Google app passwords](https://myaccount.google.com/apppasswords).
3. Create a password named `Art Income Tracker`.
4. In the GitHub repository, open **Settings → Secrets and variables → Actions**.
5. Add `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`, and `DIGEST_TO`.
6. Run the **Art income digest** workflow once from the Actions tab.

Do not paste the app password into chat or commit it.

## Usage

1. Open the app and fetch new items.
2. Review anything marked **Needs review**, especially payout method.
3. Set status as you apply, finish, or skip.
4. Add Manila auditions, grants, or client leads by hand when a site has no public feed.
5. Log income when it arrives.
6. Open **Digest** to preview the email.

Check every listing before applying. Never pay a fee to start a gig, and skip any request to train an AI or clone a voice.

## Sources used

The app reads public feeds that allow automated access: Only Hiring, Jobicy, Himalayas, Remotive, We Work Remotely RSS, Working Nomads, Remote OK, IndieBridge, FreeTender, and Grants.gov. It does not scrape Reddit, OnlineJobs.ph, or other sites whose terms forbid automated collection. Theater boards in Manila are added by hand until a public feed exists.

## Scripts

- `npm test` — parser, filter, expiry, earnings, and digest tests
- `npm run lint` — lint
- `npm run build` — production build
- `npm run digest -- --dry-run` — print a digest without sending mail
- `npm run digest:sample` — write `tmp/sample-digest.html`
