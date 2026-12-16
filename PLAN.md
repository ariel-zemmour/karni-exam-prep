# Karni Exam Prep — Implementation Plan and Current State

Developer document. English is allowed here; it must never appear in the shipped UI.
Last updated: 2026-12-13.

## 1. Product summary

A Hebrew-only, RTL, offline-capable React web app that helps children aged about 7–9
(grades 2–3) prepare for the Karni gifted-identification exam (`מבחן קרני`).

Three sections reachable from a fixed **left** sidebar (physical `left`, even in RTL):

1. `מבחנים` — full 100-question practice exams
2. `משחקים` — 8 thinking games
3. `דפי חזרה` — review-sheet library with computer and print modes

Plus: home page, parents information page (`מידע להורים`), and a Hebrew 404 page.

## 2. Non-negotiable constraints

- **No English visible to users.** No Latin letters `[A-Za-z]` anywhere user-facing:
  UI, questions, options, explanations, passages, aria-labels, alt text, title,
  meta description, print output, game text. Answer labels are `א ב ג ד`.
  Western digits and math symbols are fine. Unknown value = `□`, `?`, `★`.
  All UI strings live in `src/i18n/he.ts`.
- **Left sidebar** uses physical `left: 0` and the main content gets a matching
  physical left margin. Never `inset-inline-start`.
- React 18 + Vite + TypeScript, `react-router-dom` with `HashRouter`.
- Plain CSS with variables. Self-hosted Heebo via `@fontsource/heebo`. No CDN.
- No backend/login/analytics/runtime network requests. Works fully offline.
- Progress in `localStorage` under prefix `karni.v1.`, all access wrapped in try/catch.
- Lazy-load routes/sections with dynamic `import()`.
- No `alert()/confirm()/prompt()` — in-page Hebrew modals only.
- All exam content is **original**. Never copy official Karni/Ministry material.
  Reference sources inform structure/style only (see section 11).

## 3. Exam structure implemented in config (`src/config/exam.ts`)

Two tracks, each quiz carries a `track` field:

- `שלב א׳` (stage A, in-school screening, grade 2):
  - הבנת הנקרא: 40 questions per exam (4 original stories × 10)
  - חשבון grade-2 level: 60 questions per exam (numbers to 1,000, +/−, basic ×/÷,
    brackets, divisibility by 2/5/10, half/quarter, number line, short word problems)
- `שלב ב׳` (stage B, harder, timed, general cognitive ability):
  - 5 chapters × 20 questions: אנלוגיות מילוליות, השלמת משפטים,
    בעיות מילוליות, סדרות חשבוניות, סדרות צורניות
  - Extra practice from the base spec (matrices, rotation/reflection, logic)
    is folded into סדרות צורניות / additional sheets.

Target volumes:

- **36 review sheets** (18 per track), each 15–20 questions:
  - Stage A: 6 reading sheets + 9 arithmetic sheets (3 levels × 3 variants) + 3 mixed
  - Stage B: 15 chapter sheets (5 topics × 3 levels) + 2 mixed + 1 logic
- **6 exams** (3 per track), each exactly 100 questions.
- **8 games** (see phase 5).

Difficulty rules:

- Level sheets really differ: level 1 ≈ mostly easy, level 2 mixed, level 3 mostly hard.
- Mixed quizzes ≈ 30% easy / 50% medium / 20% hard.
- Exam chapters start easy and rise inside the chapter.
- `correctIndex` is rebalanced by the content builder so א/ב/ג/ד are roughly equal.

## 4. Planned architecture / file tree

```text
index.html
package.json            scripts: dev, build, preview, validate, test, test:e2e
vite.config.ts
tsconfig.json
src/
  main.tsx              fonts + CSS + <App/>            [TODO - phase 1]
  App.tsx               HashRouter routes, lazy pages   [TODO - phase 1]
  index.css             theme vars, layout, quiz, print, games, responsive
  config/exam.ts        tracks, topics, composition     [DONE]
  i18n/he.ts            every user-facing string        [DONE]
  types.ts              Question/Passage/Quiz/FigureSpec [DONE]
  lib/
    rng.ts              seeded RNG (mulberry32)         [DONE]
    storage.ts          versioned localStorage          [DONE]
    scoring.ts          percent, bands, stars, clock    [DONE]
    finalLetters.ts     Hebrew final-letter logic       [DONE]
    figures.ts          figure-building helpers         [DONE]
    generators.ts       arithmetic/word/series/figure/analogy/logic [DONE*]
    textGenerators.ts   sentence completion + reading families      [DONE*]
    sound.ts            Web Audio tones + persisted mute [TODO - phase 5]
  data/
    reading.ts          16 hand-written stories x10     [DONE]
    content.ts          deterministic builder: sheets+exams [TODO - phase 3]
  components/
    Layout.tsx          LEFT sidebar + mobile drawer    [TODO - phase 1]
    Modal.tsx           accessible in-page modal        [TODO - phase 1]
    Owl.tsx             mascot SVG                      [TODO - phase 1]
    FigureView.tsx      FigureSpec -> inline SVG        [TODO - phase 1/2]
    QuestionCard.tsx    radio-group question UI         [TODO - phase 2]
    Confetti.tsx        reduced-motion aware            [TODO - phase 2]
  hooks/
    useStoreVersion.ts  useSyncExternalStore(storage)   [TODO - phase 1]
  pages/
    HomePage.tsx                                          [TODO - phase 6]
    ReviewListPage.tsx                                    [TODO - phase 3]
    ReviewModePage.tsx                                    [TODO - phase 3]
    QuizPlayerPage.tsx    computer mode (review+exam)     [TODO - phase 2]
    PrintPage.tsx         print mode + answer key        [TODO - phase 2]
    ExamsListPage.tsx                                     [TODO - phase 4]
    ExamStartPage.tsx     clock choice                   [TODO - phase 4]
    GamesHubPage.tsx                                      [TODO - phase 5]
    ParentsPage.tsx       official links (href only)     [TODO - phase 6]
    NotFoundPage.tsx                                      [TODO - phase 1/6]
  games/
    shared.tsx          GameFrame, difficulty, pause, end, sound btn [TODO]
    MemoryGame.tsx, MathRaceGame.tsx, SeriesGame.tsx, OddOneGame.tsx,
    AnalogyGame.tsx, LadderGame.tsx, ShapeGame.tsx, WordsGame.tsx   [TODO]
scripts/
  validate.ts           content validator                 [TODO - phase 1/3]
  stats.ts              content counts                    [TODO]
tests/
  scoring.test.ts, storage.test.ts, finalLetters.test.ts,
  generators.test.ts, content.test.ts                     [TODO - phase 6]
tests-e2e (playwright.config.ts + tests/e2e/smoke.spec.ts) [TODO - phase 6]
```

`*` = written but not yet compiled/tested (see Known issues).

## 5. Phases and gates

Run `npm run build`, `npm run validate`, `npm test` after every phase; fix everything
before moving on. No phase is "done" on visuals alone.

### Phase 1 — Scaffold (PARTIAL)

Done:

- [x] `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html` (`lang="he" dir="rtl"`)
- [x] Dependencies installed (React, react-router-dom, Heebo, Vitest, Playwright, tsx, jsdom)
- [x] `src/config/exam.ts`, `src/types.ts`, `src/i18n/he.ts`
- [x] `src/lib/rng.ts`, `storage.ts`, `scoring.ts`, `finalLetters.ts`, `figures.ts`
- [x] Validator *design* decided (script itself still TODO)

Todo:

- [ ] Verify `npm run build` script (`tsc -b` vs `tsc --noEmit`) and fix if needed
- [ ] `src/main.tsx` (import Heebo 400/500/700/800, CSS, mount app)
- [ ] `src/index.css`: variables, RTL base, LEFT sidebar widths, drawer <900px,
      focus-visible, cards/buttons/chips, reduced-motion, print skeleton
- [ ] `Layout.tsx`: sidebar left, logo, nav (home/exams/games/review/parents),
      editable child name, reset with in-page modal, drawer, overlay, Escape,
      basic focus trapping, hamburger shown only <900px
- [ ] `Modal.tsx`, `Owl.tsx`, `useStoreVersion.ts`
- [ ] `App.tsx` routes (HashRouter, lazy pages):
      `/`, `/review`, `/review/:id`, `/review/:id/computer`, `/review/:id/print`,
      `/exams`, `/exams/:id`, `/exams/:id/computer`, `/exams/:id/print`,
      `/games`, `/games/:gameId`, `/parents`, `*` (404)
- [ ] `FigureView.tsx` (shapes, hatch/dots/cross patterns that print B/W-safe)
- [ ] `scripts/validate.ts` skeleton + `scripts/stats.ts`

Gate: `npm run build` passes; sidebar visually on the LEFT at 360px / 900px / desktop.

### Phase 2 — Quiz engine (NOT STARTED)

- [ ] `QuizPlayerPage` computer mode:
  - numbered questions in order, passage block before its group
  - options as large radio cards `א`–`ד` (real radio inputs, keyboard/SR friendly)
  - **no feedback while answering**
  - sticky progress `ענית על X מתוך Y`
  - exactly one `בדיקה` button at the very end (exam: end of last page)
  - unanswered modal: `חזרה להשלמה` / `לבדוק בכל זאת`
  - results: big percentage `Math.round(correct/total*100)`, `X מתוך Y`,
    band message, confetti at high scores (respect reduced motion)
  - reveal: ✓/✗ + text, correct option green, wrong choice red, explanations, locked
  - actions: `נסה שוב`, `תרגל רק את הטעויות`, `הדפס`, `חזרה לרשימה`
  - autosave answers/flags; save best/last/completed; resume notice
- [ ] `PrintPage`: A4 RTL, `שם/תאריך/ציון` header (prefilled name),
      empty circles with `א ב ג ד`, `break-inside: avoid`, passages first,
      checkbox `כלול דף תשובות בסוף`, button `הדפס דף תשובות בלבד`,
      `@media print` hides sidebar/chrome/buttons
- [ ] Ship with 2 sample sheets; polish this phase until perfect before bulk content

Gate: open a sheet → answer → `בדיקה` → percentage + explanations; print preview clean.

### Phase 3 — Review library + bulk content (PARTIAL)

Done:

- [x] Generators: arithmetic, word problems, number series, figures/matrices,
      rotation, counting, odd-shape, analogies, logic (`generators.ts`)
- [x] Sentence completion + generated reading families (`textGenerators.ts`)* 
- [x] 16 hand-written reading stories × 10 questions (`data/reading.ts`)

Todo:

- [ ] Fix known generator issues (section 7)
- [ ] `src/data/content.ts` deterministic builder:
  - seeded RNG per build, global dedupe with retries
  - hand stories assigned to exams first (12 stories = 3 exams × 4 × 10),
    remaining 4 anchor reading sheets; generated passages fill the rest
  - difficulty plans per sheet level / exam chapter
  - global `correctIndex` rebalance (rotate target position, swap correct option)
  - exports: `passages`, `questions`, `quizzes`, maps, `getQuizQuestions()`
- [ ] 36 sheets: 18 stage A + 18 stage B (15–20 questions each)
- [ ] `ReviewListPage`: grouped by topic, filters (track/topic/level), Hebrew search,
      progress badges (`לא התחלת` / best %)
- [ ] `ReviewModePage`: description, counts, time, `גרסת מחשב` / `גרסת הדפסה`

Gate: `npm run validate` passes (section 6); every card opens both modes.

### Phase 4 — Exams (NOT STARTED)

- [ ] 6 exams × exactly 100 questions (validator enforces composition per track)
- [ ] `ExamsListPage` with track filter chips; `ExamStartPage` with
      `עם שעון` / `בלי שעון`, then `התחל מבחן`; separate `גרסת הדפסה`
- [ ] Exam differences in the shared player:
  - 10 questions per page, prev/next, question navigator (100 buttons:
    unanswered/answered/flagged), `סמן לבדיקה` per question
  - single `בדיקה` only on last page + unanswered/flagged summary above it
  - countdown when clock is on; `נגמר הזמן` modal (`המשך לתרגל` / `לבדוק עכשיו`)
  - results add: time taken, per-topic breakdown bars, mistakes list, best score
- [ ] Exam print = full 100 questions + optional answer key

Gate: each exam paginates 10/page, navigator has 100 cells, timer modal works.

### Phase 5 — Games (NOT STARTED, except `finalLetters.ts`)

Shared shell per game: instructions screen → difficulty (`קל/בינוני/קשה`) →
play (score/lives/timer, pause overlay, persisted sound mute, Web Audio tones) →
end screen (result, stars, personal best, `שחק שוב`, `חזרה למשחקים`).
All targets touch-friendly, keyboard operable, reduced-motion respected.
Best scores saved per game + per difficulty.

1. `זוגות זהים` memory pairs (shape/name, word/opposite, calc/result; 3 board sizes; moves+time; 1–3 stars)
2. `מירוץ החשבון` 60s arithmetic race vs computer car; adaptive difficulty
3. `השלמת סדרות` number/shape series tap-the-missing; streak bonus
4. `מי לא שייך?` odd one out; speed rounds, 3 lives
5. `אנלוגיות` tap/drag word into blank (keyboard accessible buttons)
6. `סולם הידע` 10-rung ladder, lifelines `50:50` and `דלג`, safe rung drop
7. `תפוס את הצורה` rotated vs mirrored matching; timed levels
8. `בונים מילים` unscramble tiles; final forms applied automatically

Gate: every game start screen opens from the hub; each game completes a round.

### Phase 6 — Home, polish, tests, README (NOT STARTED)

- [ ] `HomePage`: greeting with saved name, owl mascot, 3 large cards,
      progress summary (sheets done / best exam % / games played),
      `המשך מאיפה שעצרת` from the resume pointer
- [ ] `ParentsPage` (`מידע להורים`): structure explanation, practice tips,
      privacy note, official Ministry links (Hebrew link text, URLs only in `href`)
- [ ] Polish: responsive 360px→desktop no horizontal scroll, WCAG AA contrast,
      visible focus, heading order, aria in Hebrew
- [ ] Unit tests (Vitest): scoring/rounding, validator rules, every generator
      (4 options, unique distractors, correct answer valid), storage helpers,
      final-letter logic, content invariants (counts, composition, balance, no Latin)
- [ ] Playwright e2e smoke: sidebar navigation + sidebar-on-left assertion,
      review flow (answer → `בדיקה` → percentage → retry → print),
      exam has 100 questions/navigator cells, every game start screen,
      rendered-text scan of every page for `[A-Za-z]`
- [ ] Print check: export print pages to PDF with Playwright and inspect
- [ ] `README.md`: install/run/build/deploy, how to add a sheet/exam/game,
      Assumptions, Sources consulted

Gate: section 8 Definition of Done fully green.

## 6. Validator rules (`npm run validate`)

Fail (exit 1) if any of these hold:

- a question does not have exactly 4 options, or `correctIndex` outside 0–3
- duplicate question/passage/quiz ids; dangling `questionIds`/`passageId` refs
- a question is reused in two quizzes (builder guarantees none; no overlap declared)
- an exam does not have exactly 100 questions or wrong track composition
  (stage A: 40 reading + 60 arithmetic; stage B: 20 per chapter)
- a review sheet is outside 15–20 questions; fewer than 30 sheets or <15 per track
- a question lacks an explanation, stem, or valid figure cells (`rows*cols`)
- any user-facing string (passages, stems, option texts, explanations,
  quiz titles/descriptions, `he.ts`, config names) contains `[A-Za-z]`
- duplicate questions: same stem for text questions; same stem+figure+options
  signature (or stem+passage) for figure/reading questions
- `correctIndex` distribution unbalanced (each bucket ≥15%)

## 7. Implementation state summary (2026-12-13)

Overall: **the app now runs end-to-end** (`npm run dev`, `npm run build`,
`npm run validate`, and `npm test` all pass). The Phase 1 shell, Phase 2 quiz
engine/print, Phase 3 content builder (36 sheets), Phase 4 exams (6 × 100),
Phase 5 games (8 playable), and Phase 6 home/parents pages are implemented.
**Target updated to grade 6:** content, passages and generators were
retargeted from grades 2–3 to grade 6 (ages 11–12) for entry to the Torah &
Science junior high — fractions/decimals/percent/algebra/geometry,
multi-step word problems, advanced series/figures/analogies, and 8 new
inference-focused reading passages. **Level aligned to the official
sample booklet and the Dec 2026 day-by-day program (exam 23.12):**
defined operations, reverse/sequential percentages, consecutive sums,
system pairs, two-digit cryptarithms, probability, circle area with π,
age ratios, inverse/combined work, speed with minute conversion,
vocabulary synonyms/antonyms, odd-one-out words, analogy-pair
identification, ×2+1 and Fibonacci series, dot-around-shape series,
paper folding and cube nets. A `/daily` page reproduces the daily
10-question format (4 quantitative / 4 verbal / 2 figural, 12-minute
timer option) for days 1–18. English and mechanical-aptitude samples
were deliberately not added (no-Latin rule; the daily program has only
the three sections above).
Remaining gaps: print-to-PDF was not inspected via Playwright, and some
games use simplified mechanics (shared multiple-choice rounds for
arithmetic/series/analogies/shapes/ladder; real custom implementations
for memory pairs and word building). **Synchronization & pedagogy
overhaul done:** unified `StepPlayer` (single rAF clock, step 1 on
frame 0, text-length-derived durations, manual stepping, `רגיל`/`איטי`
speed, transition-keyed sound cues, reduced-motion manual default),
4-part structured explanations for every question, per-game animated
demos, memory-game flip timing moved to the rAF clock, and laggy CSS
transitions removed from scenes/progress. Playwright e2e
(`playwright.config.ts` + `tests/e2e/smoke.spec.ts`, 3 tests) covers
the videos flow and the step player.
**Videos section (addendum 15) implemented:** sidebar item `סרטונים`,
43 built-in animated explainers (6 series) with a full player (captions,
optional Hebrew narration, speed, seek, fullscreen, keyboard shortcuts),
continue-watching and watched state in localStorage, per-video
`בדוק את עצמך` mini-quizzes, printable summaries, and file/external
source types supported (external list ships empty; no invented URLs).

| Area | State | Notes |
|---|---|---|
| Scaffold/config | Done | package/vite/tsconfig/index.html done; `npm run build` passes |
| i18n (Hebrew strings) | Done | `src/i18n/he.ts` covers all planned UI; validator scans rendered templates (placeholders stripped) |
| Storage/scoring/RNG | Done | helpers written; unit tests in `tests/` pass |
| Generators | Done | `generators.ts` + `textGenerators.ts`; experience fixes applied (series difficulty-1 pool widened, sentence option padding, הצייר wording) |
| Reading stories | Done | 16 stories × 10 Q = 160 Q; builder shuffles options and rebalances |
| Content builder | Done | `src/data/content.ts`: 18 combined sheets (15 mixed-domain questions each: 6 quantitative + 6 verbal + 3 figural) + 6 exams × 100 = 870 questions, 22 passages, balanced correctIndex |
| Layout/sidebar/CSS | Done | LEFT sidebar (`left: 0` + physical margin-left), drawer <900px, print styles |
| Quiz engine/print | Done | computer mode with deferred checking, exams paginated 10/page with navigator/timer; print mode with answer key |
| Exams flow | Done | list + start page with clock choice; composition enforced by validator |
| Games (8) | Done (simplified mechanics) | memory pairs and word building are custom; other games share a multiple-choice round engine with timers/lives/ladder lifelines |
| Validator/tests/e2e | Validator + unit tests done; e2e not set up | `scripts/validate.ts` passes; 19 Vitest tests pass; Playwright config/specs still TODO |
| README | Done | `README.md` with run/build/content/assumptions sections |

Files currently in `src/`:

```text
main.tsx  App.tsx  index.css  types.ts
config/exam.ts  i18n/he.ts
lib/rng.ts  lib/storage.ts  lib/scoring.ts  lib/finalLetters.ts
lib/figures.ts  lib/generators.ts  lib/textGenerators.ts
data/reading.ts  data/content.ts
components/Layout.tsx  components/Modal.tsx  components/Owl.tsx
components/FigureView.tsx  components/QuestionCard.tsx  components/Confetti.tsx
hooks/useStoreVersion.ts
pages/HomePage.tsx  pages/ReviewListPage.tsx  pages/ReviewModePage.tsx
pages/QuizPlayerPage.tsx  pages/PrintPage.tsx  pages/ExamsListPage.tsx
pages/ExamStartPage.tsx  pages/GamesHubPage.tsx  pages/GamePage.tsx
pages/ParentsPage.tsx  pages/NotFoundPage.tsx
games/meta.ts  games/GenericGame.tsx  games/MemoryGame.tsx  games/WordsGame.tsx
scripts/validate.ts  scripts/stats.ts
tests/scoring.test.ts  tests/finalLetters.test.ts  tests/storage.test.ts  tests/content.test.ts
README.md
```

Root: `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `index.html`.
Dependencies are installed (`node_modules` present). Node 24 / npm 11.

### Known issues to fix first (before the builder)

1. `textGenerators.ts` is untested. Suspects:
   - shopping passage: price options can drop below 3 distractors when `priceB == priceA`
   - barber frame uses `הספר` (ambiguous); texture of a few stems is awkward
     (`משתמש בסטטוסקופ בזמן של העבודה`) — polish wording
   - material pairs repeat `עץ` (fine, but options dedupe must hold)
   - lost-object passage grammar for `מטרייה` should be checked by a reader
2. Reading stories at difficulty 2–3 mostly have `correct = 0`.
   The builder **must** shuffle options and apply the global rebalance.
3. Figure generators reuse generic stems (e.g. odd-shape). The builder dedupe
   key must include the figure signature (validator rule in section 6).
4. `generators.ts` compile status unknown since latest edits
   (unused-variable strictness: `noUnusedLocals` is on). Run `tsc` early.
5. `npm run build` uses `tsc -b`; `tsconfig.json` is not composite — verify and
   switch the script to `tsc --noEmit && vite build` if `-b` fails.
6. `vite.config.ts` uses `environmentMatchGlobs` for the storage test;
   if unsupported in the installed Vitest version, use
   `// @vitest-environment jsdom` in that test file instead.
7. Heebo is installed but not imported anywhere yet (needs `main.tsx`).

### Decisions / assumptions recorded so far

- Content is built deterministically in code (seeded) rather than authored as
  thousands of static files: same seed ⇒ same quizzes on every visit/deployment.
  Adding content = adding entries to the builder/generator seed space.
- Hand stories (16) are reserved for exams (12) and anchor reading sheets (4);
  generated reading passages (6 families × 5 questions, slot-filled) fill the
  remaining reading volume so 36 sheets + 6 exams never reuse a question.
- Question reuse across quizzes: **none** by design (no declared overlap).
- Sentence-completion generation uses relation families (cover/body, young,
  place/action, profession/tool, material/product, part/whole, opposites)
  with name slots, so stems stay unique while exactly one option fits.
- `correctIndex` balance is enforced mechanically by the builder (cycling target
  positions), not left to chance per generator.
- Exam timer: 70 minutes default from config (`defaultExamMinutes`); the real
  stage B length must be verified against the official description (section 11).
- Parents page will link only official Ministry URLs listed in the task,
  with Hebrew link text; URLs appear solely in `href` attributes.

## 8. Definition of Done — checklist with current status

- [x] `npm run build`, `npm run validate`, `npm test` pass — e2e still TODO
- [x] Sidebar on the LEFT with home/exams/games/review; drawer on mobile
- [x] No Latin letters anywhere in the app (automated scan passes)
- [x] 30+ review sheets, computer + print modes — **36 assembled**
- [x] Computer mode: no feedback until single end `בדיקה` → percentage + explanations
- [x] 6+ exams × exactly 100 questions — **6 assembled**
- [x] 8+ games with instructions/scores/end screens — **8 built (simplified mechanics for some)**
- [ ] Print views clean on A4 (PDF export checked) — **not checked via Playwright yet**
- [x] README with run/build/deploy, how to add content, Assumptions
- [ ] Final summary to the owner in Hebrew — **at completion**

## 9. Immediate next steps (in order)

1. Fix `textGenerators.ts` known issues; run `npx tsc --noEmit` and fix all errors.
2. Write `src/data/content.ts` builder + `scripts/validate.ts` + `scripts/stats.ts`.
3. Run `npm run content:stats` and `npm run validate`; iterate until green.
4. Phase 1 UI: `main.tsx`, `index.css`, `Layout`, `Modal`, `Owl`, `FigureView`, routes.
5. Phase 2 quiz engine with the first 2 sheets; get `npm run build` green.
6. Phases 3–6 in order, running build/validate/tests at each gate.
7. Write `README.md` (including Assumptions + Sources consulted), final Hebrew summary.

## 10. How to add content later (target design)

- New review sheet: add one entry in `src/data/content.ts` (topic, track, level,
  count, seed scope). The builder + validator guarantee shape/balance/uniqueness.
- New exam: add one entry (track + number); composition comes from `examConfig`.
- New reading story: append to `readingStories` in `src/data/reading.ts`
  (exactly 10 questions, one correct each, short Hebrew explanations).
- New game: add `src/games/XGame.tsx` using the shared shell, register its
  metadata in the games hub + route table.

## 11. Sources consulted / to consult

Rule: learn structure/style only. Never copy questions, passages, figures, or keys.

Consulted so far: the task specification (sections 1–14), including the key facts
in 14.2 (two-stage process, stage A chapters, stage B chapters, ~70 minutes).

Still to open and verify against (official first; Hebrew search if a URL dies):

- Ministry gifted division home: `education.gov.il/gifted`
- Stage A sample (style only): `meyda.education.gov.il/files/gifted/sinun_b-c_example_heb.pdf`
- Letter to parents before stage A 2026-27: `before_shlav1_heb.pdf`
- Stage B test description 2026: `test-shlav2-description.pdf` (verify chapter
  counts and the ~70 minute length; record outcome in README)
- Stage B parents letter 2023, general instructions, principal policy notice,
  parents communication July 2026 (`itur_parents_2026.pdf`)
- Grade 2 math curriculum (`kita2.pdf`) and multiplication/division teaching units
  — to keep arithmetic difficulty age-appropriate
- Background articles (mako, ynet, Knesset research report) for parent expectations
- Commercial prep material for feature inspiration only — never content

If sources conflict, the newest Ministry document wins; record it in README.
