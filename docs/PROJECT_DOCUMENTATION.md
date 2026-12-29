# Art Income Tracker — project documentation

This note is for Chai. The app now lives on Cloudflare Pages, not Grok Build.

## System design

There are five parts:

1. **Cloudflare Pages** serves the React screens from `https://art-income-tracker.pages.dev`.
2. **Pages Functions** handle sign-in and the API.
3. **D1** stores opportunities, earnings, settings, fetch history, and exchange rates.
4. **Public feeds** supply new opportunities.
5. **GitHub Actions** deploys the site and sends the email digest.

The free Cloudflare plan is the target. A refresh fetches one source per request so each Pages Function stays small.

## Data flow

1. You open the Pages URL.
2. If the session cookie is missing, the login page asks for the owner password.
3. The password is checked against the `OWNER_PASSWORD` Pages secret. The code never contains that password.
4. After sign-in, the API reads and writes only the owner rows in D1.
5. **Fetch new items** calls the API once per source.
6. Each listing is normalized, filtered, and saved.
7. Expired items are archived.
8. Earnings are converted to PHP with a public daily rate.
9. The digest page renders new items, this week's deadlines, and this month's earnings.

The scheduled email still runs in GitHub Actions. It fetches public sources and skips sending until the Gmail secrets exist. Earnings stay in the app database; the digest preview includes them.

## Cloudflare deploy steps

1. In GitHub, add repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
2. Push or merge to `main`.
3. The deploy workflow creates D1 database `art-income-tracker` if needed, applies migrations, and runs `wrangler pages deploy dist --project-name art-income-tracker`.
4. In the Cloudflare dashboard, open the Pages project and add secrets `OWNER_PASSWORD` and `SESSION_SECRET`.
5. Open the `pages.dev` URL from the deploy log and sign in.

If the repository secrets are absent, the workflow prints that deploy was skipped and exits successfully.

## Beginner-friendly code walkthrough

- `functions/_middleware.ts` blocks the app and API until the session cookie is valid.
- `functions/api/[[path]].ts` is the API: login, opportunities, earnings, digest, settings, and sources.
- `src/lib/auth.ts` checks the password and signs the session cookie with `SESSION_SECRET`.
- `src/lib/repo.ts` reads and writes D1.
- `src/lib/filters.ts` holds the standing rules.
- `src/pages/` contains the screens.
- `scripts/deploy-cloudflare.mjs` is what GitHub Actions runs.

## How to add a new source

1. Confirm the site offers a public API or RSS feed and allows automated reading.
2. Save a small fixture in `tests/fixtures/`.
3. Add a parser in `src/lib/parsers.ts`.
4. Add the source to `SOURCES` in `src/lib/sources.ts`.
5. Add a parser test and run `npm test`.

## How to explain it to clients

> I keep a private tracker for art income. It watches public gig, grant, and contest feeds, keeps work that is open to the Philippines and payable here, and ignores anything that wants AI training or voice cloning. I review every lead before I apply. When a project pays, I log it so I can see monthly totals in pesos.

Do not share the owner password, Pages secrets, or Cloudflare token.
