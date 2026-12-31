# Art Income Tracker

A private tracker for art income opportunities and earnings. It runs on **Cloudflare Pages** with Pages Functions and a D1 database, on the free tier.

The live address is meant to be `https://art-income-tracker.pages.dev`. If that name is taken, Cloudflare assigns a nearby `pages.dev` name and the deploy log shows the real URL.

## Features

- Opportunity tracker for art and design gigs, voice and audio, songwriting, Manila theater, creator platforms, affiliate and donation programs, contests, and grants
- Manual adds, plus fetches from public APIs and RSS feeds
- Standing filters: open to the Philippines, payable to the Philippines, ₱0 to start, part-time friendly, and no AI-training or voice-cloning terms
- Automatic archive of expired items
- Earnings log with PHP conversion and monthly totals
- Digest preview, plus a GitHub Actions email that sends with Resend and skips until a mail key exists
- Opens directly for this prototype. Owner sign-in code is present but off unless `AUTH_ENABLED` is set to `true`
- Basic rate limiting on write API routes

## Architecture

```mermaid
flowchart TD
    A[Chai opens art-income-tracker.pages.dev] --> B[Pages Functions middleware]
    B --> C{AUTH_ENABLED?}
    C -->|No| E[React app]
    C -->|Yes| D[Optional owner sign-in]
    D --> E
    E --> F[Pages Functions API]
    F --> G[(D1 database art-income-tracker)]
    E --> H[Fetch one public source at a time]
    H --> I[Standing filters]
    I --> G
    J[GitHub Actions on push to main] --> K{Cloudflare secrets set?}
    K -->|No| L[Skip deploy]
    K -->|Yes| M[Apply D1 migrations]
    M --> N[wrangler pages deploy]
    O[GitHub Actions digest] --> P{RESEND_API_KEY set?}
    P -->|Yes| R[Send with Resend]
    P -->|No| S{Gmail fallback set?}
    S -->|Yes| T[Send with Gmail]
    S -->|No| Q[Skip email]
```

## Tech stack

| Layer | Choice |
| --- | --- |
| Hosting | Cloudflare Pages, free tier |
| API | Pages Functions |
| Database | D1, binding `DB`, database name `art-income-tracker` |
| Sign-in | Off by default. Optional later with `AUTH_ENABLED=true` plus Pages secrets |
| Front end | Vite, React, TypeScript |
| Email | GitHub Actions with the Resend REST API; Gmail optional fallback |

## Setup

1. Use Node.js 20 or newer.
2. Run `npm install`.
3. Apply local migrations: `npx wrangler d1 migrations apply art-income-tracker --local`.
4. Run `npm run dev` and open the local Pages URL. The prototype opens without a password.

## Cloudflare deploy

The GitHub Actions workflow **Deploy to Cloudflare Pages** runs on every push to `main`. It skips cleanly if these repository secrets are missing:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

When they are present, the workflow creates the D1 database and Pages project if needed, applies D1 migrations, and runs `wrangler pages deploy`.

Create an API token that can edit Cloudflare Pages, D1, and Workers scripts for account `078c2c1d4c92050dc70ab1eea3b62941`. Store the token and that account id as the two repository secrets above.

The prototype does not need an owner password. `AUTH_ENABLED` stays `false` in `wrangler.jsonc`.

To turn sign-in on later, set `AUTH_ENABLED` to `true` and add these Pages secrets:

- `OWNER_PASSWORD`
- `SESSION_SECRET`

```sh
npx wrangler pages secret put OWNER_PASSWORD --project-name art-income-tracker
npx wrangler pages secret put SESSION_SECRET --project-name art-income-tracker
```

## Turn on email

The digest workflow sends through the Resend REST API. Add this repository secret:

- `RESEND_API_KEY` — create it at [Resend API keys](https://resend.com/api-keys)

Optional repository secrets:

- `RESEND_FROM` — defaults to `Art Income <onboarding@resend.dev>`
- `DIGEST_TO` — defaults to `charlenecordero28@gmail.com`
- `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` — used only when `RESEND_API_KEY` is missing

If neither Resend nor Gmail is configured, the workflow skips sending and exits successfully. Repository variable `DIGEST_FREQUENCY` can be `weekly` or `daily`.

The Resend test sender `onboarding@resend.dev` can deliver only to the email address on the Resend account. After a domain is verified, set `RESEND_FROM` to an address on that domain.

### Add the Resend key

1. Create a Resend API key.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions**.
3. Add `RESEND_API_KEY`.
4. Optionally add `RESEND_FROM` and `DIGEST_TO`.

## Usage

1. Open the Pages URL. The prototype opens without a password.
2. Fetch new items, one public source at a time.
3. Review items marked **Needs review**.
4. Add Manila auditions or private leads by hand.
5. Log earnings when money arrives.
6. Open **Digest** to preview the email.

## Sources

The app reads public feeds: Only Hiring RSS, Jobicy, Himalayas, Remotive, We Work Remotely RSS, Working Nomads, Remote OK, IndieBridge, FreeTender, and Grants.gov. It does not scrape sites whose terms forbid automated access.

---

## Portfolio summary

**Art Income Tracker** is listed on [charlenecordero.com/portfolio](https://charlenecordero.com/portfolio) under **AI & Automation**.

Tracker for art, voice, and music gigs, with eligibility filters, PHP earnings logs, monthly totals, and an email digest.

- **Portfolio status:** Live
- **Live demo:** [https://art-income-tracker.pages.dev](https://art-income-tracker.pages.dev)
- **Portfolio tags:** TypeScript, GitHub Actions, Web app

## Project structure

Top-level files and folders:

```
.dev.vars.example
.env.example
.github/
.gitignore
README.md
docs/
eslint.config.mjs
functions/
index.html
migrations/
package-lock.json
package.json
public/
scripts/
src/
tests/
tsconfig.json
vite.config.ts
vitest.config.mts
wrangler.jsonc
```

## Roadmap

- More opportunity sources
- Charts for earnings over time

## License

No license file is included yet. Until one is added, all rights are reserved by the author. Ask before reusing the code or content.
