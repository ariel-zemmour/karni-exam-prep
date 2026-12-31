# REPORT-DRESSUP — 3D dressing room upgrade ("הדמות שלי")

Commit: `0703d93` (implementation; docs/report commit follows).
Production: `dpl_BLujABHA3THXiBU1TaHpT9c5G53u` → `https://karni5.vercel.app`.
Plan written before code changes: `DRESSUP-PLAN.md`.

## What changed

### Layout and UI (`src/pages/DressUpPage.tsx`, `src/index.css`)
- Kept the existing sidebar/header (no second header) and route `/#/dressup`;
  title `הדמות שלי` + subtitle `חדר ההלבשה של הדובי`.
- Added a top stars pill showing the existing `getTotalStarsBothTracks()` value.
- Purple-toned page wrapper (`.dressup-page`) with two white rounded cards:
  - **Right card** (`.card.dressup-preview`): character stage in three.js,
    vertical `.dressup-slots` column of slot buttons (original inline SVG icon +
    Hebrew label) on the side, `360°` rotation controls under the character
    (left arrow, clickable `360°` button, right arrow), and `שמור תלבושת` button.
  - **Left card** (`.card.dressup-items-panel`): category chips (`role=tab`) at
    top (`.dressup-tabs`), grid of item cards with original SVG thumbnail
    (`svg.dressup-thumb`) + Hebrew name, selected outline and lock note
    `נפתח ב-X כוכבים` for locked items (disabled, cannot be selected), and
    `שמור תלבושת` button at the bottom.
- Both save buttons call the same `save()` that only calls `setBearOutfit(draft)`
  (existing `karni.v1.bearOutfit` versioned storage, try/catch wrapped inside
  `storage.ts`). No stars, points, achievements, progress or profile data are
  touched.
- Human character reload fix: the initial tab is now valid for the saved
  character (humans start on `חולצות` because fur is hidden for them), and an
  `activeTab` fallback prevents an empty item grid.
- **Category reconciliation:** the existing 6 categories/labels were kept
  (`צבע פרווה`, `כובעים`, `משקפיים ואביזרים`, `חולצות`, `מכנסיים`, `נעליים`)
  because existing unit tests, e2e tests and validator require those exact
  names (the mockup's categories כובע/חולצה/מכנסיים/נעליים/משקפיים/אביזרים are
  all covered by them; fur is the extra bear/fox category).
- Locked items still render `נפתח ב-X כוכבים` and are disabled.

### Rotation and 3D preview (`src/components/DressUp3DPreview.tsx`, `src/lib/dressup3d.ts`)
- Horizontal drag rotates freely around the vertical axis in the drag
  direction at drag speed; vertical rotation stays locked/clamped (no flip).
- Left/right controls rotate exactly ±45°; keyboard arrows and double-click
  reset still work.
- `360°` is now a button (not static text) that runs a full 360° turn
  (`spinFullTurn`, 700 ms, `fullTurnYaw`) and returns to the starting angle;
  `data-spinning` is exposed while turning.
- Pointer-down focuses the preview so arrow keys work after interaction.
- WebGL unavailable → same outfit static `Mascot`, rotation controls
  (including the 360° button) hidden, no browser/setup message (unchanged
  path, verified by unit tests).
- FPS <30 for two seconds lowers render pixel ratio (unchanged code path,
  not suppressed); 60fps target still depends on the device GPU.
- three.js remains npm `three@0.188.0` only, imported solely by the lazy
  `/dressup` chunk (`DressUpPage-*.js`, ~674 kB; Vite >500 kB advisory left
  visible, not suppressed in `vite.config.ts`). No CDN URL.

### Models (`scripts/build-models.mjs`, `src/assets/models/*.glb`)
- All 5 models regenerated with the same original primitive-builder script.
  Added named `hat-anchor` node under `head` in every model and paw/hand
  meshes for bear and fox so all characters are full-body. Hats attach to
  `hat-anchor` when present (same visual world position as before).
- Models remain original and tiny (29–34 KB each, <1 MB):
  - `src/assets/models/bear.glb` — 29,556 bytes
  - `src/assets/models/boy.glb` — 29,372 bytes
  - `src/assets/models/girl.glb` — 29,544 bytes
  - `src/assets/models/fox.glb` — 34,176 bytes
  - `src/assets/models/robot.glb` — 31,232 bytes
- **Who made them:** all five are original works generated procedurally by
  the repository's `scripts/build-models.mjs` (three.js primitives, no
  downloaded or third-party assets, no designer asset was used). **A designer
  should later replace them with a higher-fidelity original GLB** for
  presentation quality; the current models are consistent original
  primitives only.
- Every model has named body parts `head`, `torso`, `legs`, `feet` and
  `hat-anchor`; clothing attaches only to named parts (`hat` → `hat-anchor`
  fallback `head`, accessory → part, shirt → `torso`, pants → `legs`,
  shoes → `feet`), and fur is a tint on `fur-*` meshes for bear/fox only.
- Character switching still loads the new model while keeping the old view,
  then removes and disposes old geometries/materials, leaving exactly one
  character object; incompatible clothing is never attached.

### Clothing catalogs (`src/components/BearLayers.tsx`, `src/lib/dressup3d.ts`)
- Kept all existing item IDs, Hebrew names, costs, parts and original
  designs; added a `none`/remove option to every category:
  fur `none` = `בלי צבע` (natural brown tint), shirt `none` = `בלי חולצה`,
  pants `none` = `בלי מכנסיים`, shoes `none` = `בלי נעליים`
  (hats/accessories already had `בלי כובע` / `בלי אביזר`).
- SVG fallback layers render nothing for `none` shirt/pants/shoes; 3D
  builder returns null for `none` in every clothing slot (including shoes)
  and removes the attached group; each category replaces only its own slot.
- Shoe thumbnails now have an explicit branch in `Thumb`.
- All item names are Hebrew with no Latin letters; all existing clothes
  remain original (no logos, teams, sponsors or national jerseys).

### Blocked brands (`src/config/blockedBrands.ts`, `scripts/validate.ts`)
- Added `emirates`, `argentina`, `ארגנטינה`, `אמירויות`. Full checked
  blocklist includes: Nike, Adidas, Real Madrid, Barcelona, Manchester
  United, Jeep, Spotify, Snapdragon, Qatar Airways, Etihad, Emirates,
  Argentina (plus Hebrew equivalents).
- Validator now also checks: required 12 brand entries present; every
  fur/hat/accessory/shirt/pants/shoes item has a Hebrew name with no Latin
  letters; item id/label has no blocked brand; every category has a `none`
  option; model file names, GLB node/mesh/material/texture/image names have
  no blocked brand; every model has `head`, `torso`, `legs`, `feet`,
  `hat-anchor`; existing <1 MB GLB and no-CDN three.js checks remain.

## Files changed / added
- `src/pages/DressUpPage.tsx`, `src/index.css`
- `src/components/DressUp3DPreview.tsx`, `src/lib/dressup3d.ts`
- `src/components/BearLayers.tsx`, `src/config/blockedBrands.ts`
- `scripts/build-models.mjs`, `scripts/validate.ts`
- `src/assets/models/{bear,boy,girl,fox,robot}.glb`
- `tests/section-dressup-room.test.ts` (new, 10 tests)
- `tests/e2e/smoke.spec.ts`, `tests/e2e/prod.spec.ts` (new room flow;
  existing save-button locators disambiguated with `.first()` because the
  layout now has two `שמור תלבושת` buttons — no assertion removed)
- `DRESSUP-PLAN.md`, `REPORT-DRESSUP.md`
- `reports/test-run.md`, `reports/deployment.md`, `reports/content-review.md`
- `reports/runs/20261231-155651-0703d93-unit.txt`,
  `reports/runs/20261231-155754-0703d93-e2e-local.txt`,
  `reports/runs/20261231-160401-0703d93-smoke.txt`,
  `reports/runs/20261231-160409-0703d93-e2e-prod.txt`,
  `reports/runs/20261231-deploy-0703d93.txt`
- `reports/screenshots/dressup-room-01-open.png` …
  `dressup-room-12-mobile.png` and
  `reports/screenshots/prod-dressup-room-01-open.png` …
  `prod-dressup-room-11-reloaded.png`; existing §65/§66 screenshots were
  refreshed with the new layout by the existing e2e flows.

## Test counts (exact, from raw runs)
- Unit (`npx vitest run`): **52/52 files passed, 337 passed, 0 failed,
  0 skipped** (`reports/runs/20261231-155651-0703d93-unit.txt`).
- E2E local (`npm run test:e2e`): **47 passed, 27 skipped, 0 failed**
  (`reports/runs/20261231-155754-0703d93-e2e-local.txt`). All 27 skips are
  the production-only specs in `tests/e2e/prod.spec.ts` (listed by name in
  `reports/test-run.md`); skipped tests are not counted as passed.
- E2E production (`KARNI_PROD_E2E=1 npm run test:e2e:prod -- --workers=1`):
  **27 passed, 0 skipped, 0 failed**
  (`reports/runs/20261231-160409-0703d93-e2e-prod.txt`).
- Production smoke (`npm run smoke:prod`): **2/2 domains OK**
  (`reports/runs/20261231-160401-0703d93-smoke.txt`).
- Validator (`npm run validate`): passed, **0 errors**; 4010 questions,
  43 passages, 106 quizzes (audits previously recorded: 3978 checked,
  3957 VALID, 21 UNDERSPECIFIED, 0 CONTRADICTORY, 0 MALFORMED — answer
  content/generators were not changed, audits were not rerun this task).
- New unit tests cover: drag changes rotation at drag speed and release
  stops; arrows rotate exactly 45°; 360° control completes a full turn and
  returns; every model has named parts + `hat-anchor` and <1 MB; character
  switch leaves exactly one character and disposes the bear; incompatible
  fur is not attached; changing one category leaves other categories
  unchanged (manager and page); remove/none removes the item from every
  slot (manager and page/fallback); catalogs have `none` + Hebrew-only
  names; save stores character + all slots, survives remount, and does not
  change stars/profile.
- New e2e flow (~local and production) verifies on the real WebGL browser:
  open "הדמות שלי", drag rotation, 360° full turn, ±45° arrows, bear→human
  switch with exactly one character object and fur slot hidden, choose
  shirt, choose hat, remove hat, change shirt with hat unchanged, save with
  stars/other storage untouched, reload restoring character and outfit, and
  no horizontal overflow at 360px (local).

## Screenshots (under `reports/screenshots/`)
Local (`dressup-room-`):
`01-open.png`, `02-drag.png`, `03-spin.png`, `04-arrows.png`,
`05-human.png`, `06-shirt.png`, `07-hat.png`, `08-hat-removed.png`,
`09-shirt-changed.png`, `10-saved.png`, `11-reloaded.png`, `12-mobile.png`.
Production (`prod-dressup-room-`):
`01-open.png`, `02-drag.png`, `03-spin.png`, `04-arrows.png`,
`05-human.png`, `06-shirt.png`, `07-hat.png`, `08-hat-removed.png`,
`09-shirt-changed.png`, `10-saved.png`, `11-reloaded.png`.

## Not verified / caveats
- **Signed-in account storage:** the repository has no cloud outfit sync
  endpoint; outfit save/restore uses the existing versioned local
  `karni.v1.bearOutfit` storage for all modes (try/catch wrapped). If an
  account-storage API is added later, save/restore should be extended to it;
  nothing else is stored per account for outfits today.
- **Visual fidelity / model quality:** models are original primitives
  (lower detail than a professional mockup); a designer should later supply
  better original GLBs. Item cards use original inline SVG thumbnails, not
  rendered 3D snapshots.
- **Performance:** 60fps target is not benchmarked on real low-end hardware;
  the FPS fallback (<30fps for 2s lowers render resolution) exists and ran in
  Chromium headless, but no throttled low-FPS e2e was added.
- **WebGL-off in a real browser:** the no-WebGL static fallback and hidden
  controls are covered by jsdom unit tests; there is no dedicated browser
  e2e that disables WebGL (headless Chromium has WebGL).
- **Audits/repair queue:** `npm run audit` was not rerun; question content
  and solver generators were untouched, so `reports/repair-queue.md` is
  unchanged.
- Unchanged deliberately: sidebar/header, footer disclaimer, `App.tsx`
  lazy route, existing storage keys/migration, exam-a-1 Q42 key,
  `sheet-combined-2` Q15 key, analytics dependency state,
  `vite.config.ts`, `tsconfig.tsbuildinfo` (never staged).
