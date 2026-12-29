# Art Income Tracker

A private tracker for art income opportunities and earnings. It runs on **Cloudflare Pages** with Pages Functions and a D1 database, on the free tier.

The live address is meant to be `https://art-income-tracker.pages.dev`. If that name is taken, Cloudflare assigns a nearby `pages.dev` name and the deploy log shows the real URL.

## Features

- Opportunity tracker for art and design gigs, voice and audio, songwriting, Manila theater, creator platforms, affiliate and donation programs, contests, and grants
- Manual adds, plus fetches from public APIs and RSS feeds
- Standing filters: open to the Philippines, payable to the Philippines, ₱0 to start, part-time friendly, and no AI-training or voice-cloning terms
- Automatic archive of expired items
- Earnings log with PHP conversion and monthly totals
- Digest preview, plus a GitHub Actions email that skips until Gmail secrets exist
- Owner-only sign-in. The password is a Pages secret, not a value in the code

## Architecture

```mermaid
flowchart TD
    A[Chai opens art-income-tracker.pages.dev] --> B[Pages Functions middleware]
    B --> C{Signed session cookie?}
    C -->|No| D[Login page]
    C -->|Yes| E[React app]
    E --> F[Pages Functions API]
    F --> G[(D1 database art-income-tracker)]
    E --> H[Fetch one public source at a time]
    H --> I[Standing filters]
    I --> G
    J[GitHub Actions on push to main] --> K{Cloudflare secrets set?}
    K -->|No| L[Skip deploy]
    K -->|Yes| M[Apply D1 migrations]
    M --> N[wrangler pages deploy]
    O[GitHub Actions digest] --> P{Gmail secrets set?}
    P -->|No| Q[Skip email]
    P -->|Yes| R[Send digest]
```

## Tech stack

| Layer | Choice |
| --- | --- |
| Hosting | Cloudflare Pages, free tier |
| API | Pages Functions |
| Database | D1, binding `DB`, database name `art-income-tracker` |
| Sign-in | `OWNER_PASSWORD` and `SESSION_SECRET` Pages secrets |
| Front end | Vite, React, TypeScript |
| Email | GitHub Actions with Gmail SMTP; Resend optional |

## Setup

1. Use Node.js 20 or newer.
2. Run `npm install`.
3. Copy `.dev.vars.example` to `.dev.vars` and set local values for `OWNER_PASSWORD` and `SESSION_SECRET`.
4. Apply local migrations: `npx wrangler d1 migrations apply art-income-tracker --local`.
5. Run `npm run dev` and open the local Pages URL.
6. Sign in with the local owner password.

## Cloudflare deploy

The GitHub Actions workflow **Deploy to Cloudflare Pages** runs on every push to `main`. It skips cleanly if these repository secrets are missing:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

When they are present, the workflow creates the D1 database and Pages project if needed, applies D1 migrations, and runs `wrangler pages deploy`.

Create an API token that can edit Cloudflare Pages, D1, and Workers scripts for account `078c2c1d4c92050dc70ab1eea3b62941`. Store the token and that account id as the two repository secrets above.

After the first deploy, add these **Pages secrets** on the `art-income-tracker` project. They are not GitHub secrets:

- `OWNER_PASSWORD` — the password Chai types to open the app
- `SESSION_SECRET` — a long random string used to sign the session cookie

```sh
npx wrangler pages secret put OWNER_PASSWORD --project-name art-income-tracker
npx wrangler pages secret put SESSION_SECRET --project-name art-income-tracker
```

Redeploy after adding the secrets if the current deployment started before they existed.

## Turn on email

The digest workflow still runs from GitHub Actions. It skips until these repository secrets exist:

- `GMAIL_ADDRESS`
- `GMAIL_APP_PASSWORD`
- `DIGEST_TO`

Optional: `RESEND_API_KEY`, `DIGEST_FROM`, and repository variable `DIGEST_FREQUENCY` (`weekly` or `daily`).

### Make a Gmail app password

1. Turn on 2-Step Verification for the Google account.
2. Open [Google app passwords](https://myaccount.google.com/apppasswords).
3. Create a password named `Art Income Tracker`.
4. In the GitHub repository, open **Settings → Secrets and variables → Actions**.
5. Add `GMAIL_ADDRESS`, `GMAIL_APP_PASSWORD`, and `DIGEST_TO`.

## Usage

1. Open the Pages URL and sign in.
2. Fetch new items, one public source at a time.
3. Review items marked **Needs review**.
4. Add Manila auditions or private leads by hand.
5. Log earnings when money arrives.
6. Open **Digest** to preview the email.

## Sources

The app reads public feeds: Only Hiring RSS, Jobicy, Himalayas, Remotive, We Work Remotely RSS, Working Nomads, Remote OK, IndieBridge, FreeTender, and Grants.gov. It does not scrape sites whose terms forbid automated access.
