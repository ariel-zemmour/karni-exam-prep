# Deployment (§30, §58.3, §64.4)

## Two addresses, one canonical (§64.4)

- Canonical: `https://karni5.vercel.app` (`SITE_BASE_URL`, unchanged).
- `https://karni-exam-prep.vercel.app` currently serves the same
  build (project production domain). Setting it to REDIRECT to the
  canonical address requires a Vercel dashboard/domain change that
  could not be completed from the CLI in this session
  (`vercel domains inspect` reports no access to either domain under
  the current CLI identity). Per §64.4's own rule ("Do not change a
  domain's content until the owner confirms which address to keep"),
  **no domain change was made**. Pending owner confirmation of which
  address to keep; both continue to serve the same production build
  (verified by `npm run smoke:prod`).

## §57 deployment review (§58.3)

- Deployment containing §57 (commit `4ff96d0` "Section 57: provisional
  Gifted chapter map…"): Vercel deployment
  `dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC`
  (`karni-exam-prep-2c3yllamh-ariel-9d45.vercel.app`), created
  Mon Dec 28 2026 16:22:28 GMT+0200, status Ready, promoted to
  production on both aliases (`karni5.vercel.app`,
  `karni-exam-prep.vercel.app`).
- **User-visible text changed by §57: NONE.** §57 touched only
  `src/config/gifted.ts` (provisional map, imported by no app code),
  `reports/content-review.md`, the validator and tests. No rollback
  was performed; the deployment was kept as-is (§58.3: rollback only
  if user-visible text changed — it did not).

## §59.3 browser verification (2026-12-28, ~16:36 local)

Clean-browser Playwright run against `https://karni5.vercel.app`
(deployment `dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC`, the §57 build):
switched to the Gifted view via the home box and screenshotted the
library, games and videos/search pages. All three show only the
empty-state message "התוכן יתווסף בקרוב." (no Karni titles, no
chapter names):

- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted-library.png`
- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted-games.png`
- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted-videos-search.png`

## §61.4 verification (2026-12-29 ~14:11 local)

Clean-browser Playwright run against `https://karni5.vercel.app`
(deployment `dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC`): switched to the
Gifted view and checked all four pages. Each shows only its title,
"התוכן יתווסף בקרוב." and the footer disclaimer — none of
"מלאים", "חוויית המבחן", "בכל תחומי המבחן", "מסלול שלבים", "כוכב",
"בכל דף" appears:

- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted61-exams.png`
- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted61-games.png`
- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted61-review.png`
- `reports/screenshots/dpl_2xHewNHVHjmtVzk7oM3Mu29j2ToC-gifted61-videos.png`

## Addresses

- Short address: https://karni5.vercel.app/ — assigned to the
  `karni-exam-prep` project as a production alias (verified with
  `vercel inspect`: aliases of the current production deployment are
  `karni5.vercel.app`, `karni-exam-prep.vercel.app`,
  `karni-exam-prep-ariel-9d45.vercel.app`). No name conflict.
- Automatic address: https://karni-exam-prep.vercel.app/ (project
  production domain) — serves the same production build.
- Per-deployment URLs (e.g. `karni-exam-prep-hzsd8w7e1-ariel-9d45.vercel.app`)
  are immutable snapshots of that deployment and keep working (HTTP 200
  verified); they are not updated by later deploys, by design.

Both domains are `*.vercel.app` project domains, so the "add domain"
step is already satisfied: `karni5.vercel.app` was assigned to this
project and points at the current production deployment. After every
production deploy Vercel re-points both aliases at the new build
(`npm run smoke:prod` verifies identical asset hashes on both).

## Fresh redeploy

Production is redeployed from `main` with `vercel deploy --prod`
(inputs changed — site constant, dependency fixes — so the build runs
fresh, not from cache), clearing the "Stale" marker.

## Build warnings (from the deployment build logs)

Read from the Vercel build events of the deployment referenced in
§30.2 (`npm warn` lines in the build log):

1. **`npm warn Unknown env config "cache-dir"`** — Vercel's builder
   injects `npm_config_cache-dir` for its build cache; current npm
   no longer recognises that config key. Platform-side, does not
   affect build output, routes, or headers. **Justified, not fixed in
   code** (there is no repo-side switch that stops Vercel injecting it).
2. **`npm warn deprecated whatwg-encoding@3.1.1`** — transitive
   dependency of the old `jsdom` (dev-only). **Fixed:** upgraded
   `jsdom` to ^27 (which uses `@exodus/bytes`); `whatwg-encoding` no
   longer appears in `package-lock.json`. All 145 unit tests pass.
3. **`npm warn install-scripts … esbuild@0.28.2 / esbuild@0.21.5`** —
   npm's allowScripts policy flagged esbuild's postinstall in the
   cloud install. **Fixed:** ran `npm install-scripts approve esbuild`,
   which records `allowScripts` approvals in `package.json`. The
   validator fails if the approval disappears.

No Vite/Rollup warnings are produced (no chunk-size or circular
warnings; nothing is suppressed in `vite.config.ts`).

## Backend and environment (§30.4)

The auth/profile service runs as Vercel Functions in this same
project (nested catch-all routes under `api/`), persisted to the
Vercel Blob store `karni-auth-db`. Production environment variables
(never in code):

- `BLOB_READ_WRITE_TOKEN` — Blob store access (all environments).
- `REQUIRE_EMAIL_VERIFICATION=false` — accounts auto-verify until a
  mail provider is configured (§23/§29).
- `VITE_API_BASE_URL` — intentionally unset: the API is same-origin
  on whichever domain serves the site, so both addresses work with
  no absolute URL in the build.
- Session secret — not applicable: sessions are random tokens stored
  hashed server-side; there is no signing secret to manage.
- Ministry values (§28) — empty by design until the owner registers
  the site as a service provider (see README "לפני ההפעלה").

Cookies (`session`, `csrf`, `device`, ministry state/nonce) are
host-only (no `Domain` attribute), so each address gets its own
cookies and sign-in works independently on both. Because the API is
same-origin, no CORS allow-list is needed for either address.

## Verification

- `npm run smoke:prod` — both addresses 200, identical hashed assets,
  `/api/health` 200 on both.
- `KARNI_PROD_E2E=1 npm run test:e2e:prod` — on both addresses: open
  a review sheet, answer one question, check, result screen shows.
- API sign-in exercised on both addresses (signup → sign-in → me →
  two-factor toggle → delete test account).
- Manual browser checks on both addresses: home (sidebar right),
  games, videos, settings, sign-in modal — no console errors.
- API check on both addresses (signup → sign-in → me → two-factor
  toggle on/off → devices → delete): all green on both domains.

## Multi-instance consistency note (§30.4 follow-up)

The nested catch-all routes are separate Vercel Functions, and Fluid
Compute may run several instances concurrently, each holding an
in-memory copy of the JSON database loaded from Blob at cold start.
Repeat requests could then hit a stale instance (observed in testing:
`me`/`toggle` 401 right after a successful sign-in on the other
domain's instance pool). Fix: every request now re-downloads the
Blob snapshot and union-merges it into the live DB before handling
(`mergeDbData` in `server/src/db.ts`, wired in `api/_handler.ts` via
the app's `beforeRequest` hook); merged state is written back and
uploaded after the response as before. Progress merges per-key
newest-wins; a record deleted on one instance may briefly reappear
from a stale peer — accepted at this scale.

Fresh-build check after the fixes: the build events of the new
production deployment contain only the platform `cache-dir` warning
(×3 mentions); the deprecated-dependency and install-scripts
warnings are gone.

## §66 3D dress-up deployment (2026-12-31)

- Commit `1c425fa` "Section 66: real three.js character preview for
  dress-up…" pushed to `main`.
- Production deployment `dpl_4Rs2maRPztofZARgWjB9syW5zTsp`
  (`https://karni-exam-prep-3fx8kdy8q-ariel-9d45.vercel.app`), Ready,
  promoted to both production aliases.
- `npm run smoke:prod`: both `karni5.vercel.app` and
  `karni-exam-prep.vercel.app` serve the same build (SMOKE OK).
- `KARNI_PROD_E2E=1 npm run test:e2e:prod -- --workers=1`: 26/26
  passed, including `prod §66: 3D character drags, switches, wears a
  shirt, rotates, saves and reloads on karni5`.
- `three@0.188.0` is bundled offline (no CDN) and lives only in the
  lazy `DressUpPage` chunk (build output: `DressUpPage-*.js` ~669 kB,
  5 GLB models ~29–34 kB each); the entry chunk does not contain
  three.js. The main entry bundle is unchanged in behavior.
- §66 screenshots (production run, `reports/screenshots/`):
  `prod-dressup-66-initial.png`, `prod-dressup-66-after-drag.png`,
  `prod-dressup-66-human.png`, `prod-dressup-66-rotated.png`,
  `prod-dressup-66-reloaded.png`; local run: `dressup-66-initial.png`,
  `dressup-66-after-drag.png`, `dressup-66-human.png`,
  `dressup-66-shirt.png`, `dressup-66-rotated.png`,
  `dressup-66-saved.png`, `dressup-66-reloaded.png`.
- Build note: Vite prints a >500 kB chunk advisory for the lazy
  `DressUpPage` chunk only (three.js). It is not suppressed in
  `vite.config.ts` (§30); the chunk is loaded only when visiting
  `/dressup`.
- Higher-quality 3D models need a designer or a licensed asset; the
  current models are original primitives (see `reports/content-review.md`,
  §66 note).

## §75 3D dressing-room upgrade deployment (2026-12-31)

- Commit `0703d93` "§75: 3D dressing room layout, remove options,
  full-turn 360, brand/Hebrew validation, tests" pushed to `main`.
- Production deployment `dpl_BLujABHA3THXiBU1TaHpT9c5G53u`
  (`https://karni-exam-prep-rehm5jia1-ariel-9d45.vercel.app`), Ready,
  promoted to both production aliases (`https://karni5.vercel.app`).
- `npm run smoke:prod`: both `karni5.vercel.app` and
  `karni-exam-prep.vercel.app` serve the same build (SMOKE OK), raw
  run `reports/runs/20261231-160401-0703d93-smoke.txt`.
- `KARNI_PROD_E2E=1 npm run test:e2e:prod -- --workers=1`: 27/27
  passed, raw run `reports/runs/20261231-160409-0703d93-e2e-prod.txt`,
  including the new `prod dress-up room: drag, 360° turn, 45° arrows,
  bear→human, clothing isolation, remove, save+reload - screenshots`.
- Local suites (`reports/runs/20261231-155651-0703d93-unit.txt`,
  `reports/runs/20261231-155754-0703d93-e2e-local.txt`): unit
  337/337 (52 files); E2E local 47 passed, 27 skipped (all
  production-only specs), 0 failed.
- No CDN: `three@0.188.0` stays bundled only in the lazy `DressUpPage`
  chunk (~674 kB; Vite >500 kB advisory only, not suppressed). GLB
  models are 29–34 kB each.
- Screenshots (production, `reports/screenshots/`):
  `prod-dressup-room-01-open.png` through
  `prod-dressup-room-11-reloaded.png`; local:
  `dressup-room-01-open.png` through
  `dressup-room-12-mobile.png` (plus refreshed §65/§66 screenshots).
