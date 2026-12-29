# מבחני המחוננים (Gifted Exams)

Hebrew-only, RTL, offline-capable React app that helps grade-6 students
(ages about 11–12) prepare for the Karni gifted exam for entry to the
Torah & Science (תורה ומדע) junior high. The shipped UI contains
no Latin letters; all user-facing strings live in `src/i18n/he.ts`.

## Run

```bash
npm install
npm run dev        # http://localhost:5173/
```

## Build / verify

```bash
npm run build      # type-check + production build
npm run validate   # content invariants (counts, balance, dedupe, no Latin)
npm run content:stats
npm test           # Vitest unit tests
```

Playwright e2e (`npm run test:e2e`, config in `playwright.config.ts`,
specs in `tests/e2e/`) covers the videos flow, the step-player
walkthrough and the game tutorial demo.

## Structure

- `src/config/exam.ts` — tracks, topics, exam composition (single source of truth)
- `src/lib/` — seeded RNG, storage (`karni.v1.` prefix), scoring, generators, figures
- `src/data/reading.ts` — 8 hand-written grade-6 passages × 10 questions
  (inference/vocabulary-focused, expository and narrative)
- `src/data/content.ts` — deterministic builder: 18 combined review sheets
  (15 mixed-domain questions each) + 6 exams × 100 questions, global dedupe
  and `correctIndex` rebalancing
- `src/components/` — right sidebar Layout (§24), Modal, Mascot (the bear, one shared
  component over `src/assets/mascot/bear/*.svg`), FigureView, QuestionCard
- `src/pages/` — home, review list/mode, quiz player, print, exams, games, parents, 404
- `src/games/` — memory pairs, word building, and a shared multiple-choice game engine
- `scripts/validate.ts`, `scripts/stats.ts` — content validator and statistics

## Explanations & step walkthroughs

Every checked question shows a structured Hebrew explanation —
מה מחפשים?, צעדי פתרון, למה האחרות לא מתאימות, והמסקנה — built by
`src/lib/explanation.ts` on top of each question's own explanation.
The "הצג הסבר מונפש" button opens the unified `StepPlayer`
(`src/components/StepPlayer.tsx`): one `requestAnimationFrame` clock,
step 1 rendered immediately on frame 0, caption durations derived from
Hebrew text length (`max(2500, length × 65)` ms), manual
previous/next steps with clickable dots, `רגיל`/`איטי` speed, step
sound cues fired on the exact transition, and manual mode by default
for reduced-motion users. The same player powers the
"איך משחקים? (הדגמה קצרה)" demo on every game page. The video player
uses the same single-clock approach (`src/lib/videoTimeline.ts`).

## Hebrew narration

All narration uses the built-in Web Speech API via
`src/utils/hebrewNarrator.ts` (100% offline, no external TTS). The
controller pre-warms the voice list on app mount, picks the best
`he-IL`/`he` voice, cancels any previous utterance before speaking,
and falls back to the text-length timer when no Hebrew voice exists
(with a Hebrew notice in the player). In `StepPlayer`, when narration
is on, each step's speech starts in the same tick as its visual state
and the next step advances 450ms after the utterance ends; pause,
step navigation, replay and unmount cancel speech instantly. Global
toggles live in the sidebar — narration on/off
(`karni.v1.narrationEnabled`), sound effects, and speech rate
(`רגיל` ×1.0 / `איטי` ×0.8), all persisted locally. Every question
card and reading passage has an "הקרא שאלה"/"הקרא קטע" button that
reads the stem and labelled options without revealing the answer;
math symbols are rewritten as spoken Hebrew words for natural pauses.

## Daily practice

`/daily` mirrors the official day-by-day preparation program for the
23.12 Torah & Science exam: 18 days, each with 10 mixed questions
(4 quantitative, 4 verbal, 2 figural) and an optional 12-minute timer.
Question styles follow the official sample booklet and the daily sheets:
defined operations, reverse and sequential percentages, age ratios,
combined and inverse work, average speed, probability (balls and dice),
vocabulary (synonyms, antonyms, idioms), odd-one-out words,
analogy-pair identification, dual-blank sentence completion,
quantifier logic, dot-around-shape series, paper folding, cube nets,
visual analogies (inner/outer swap), 2×2 matrices, rotation-vs-mirror
odd-one-out, triangle counting, cube-stack counting, and lever
mechanics. Unknowns use □/△ symbols and π is written as "פאי" to keep
the no-Latin rule. The English sample was not added for the same reason.

## Videos

The videos section (`/videos`) ships 43 built-in videos in two formats
(each catalog entry declares `format`):

- **מצגת עם־מגיש (`presenter`, default for every skill video):** the bear
  stands beside a clean slide and explains it out loud — slide with one
  main idea and at most 5 short labels on one side, bear with a speech
  bubble showing the current narration line on the other. Scenes: hook
  title → idea → principles → worked example (problem → "שאלה לחשיבה"
  think pause → step scenes → why-wrong elimination → answer) → recap.
  The think pause stops the timeline, the bear asks the child to try,
  and playback continues on the המשך button (or automatically after
  15 seconds). Child videos run 90–180 seconds, parent videos up to 240.
- **מונפש (`animated`):** kept only for the short "מכירים את המבחן"
  concept series (s1), which does not teach a test skill per se.

All series except s1 are presenter videos (35 of 43); `npm run validate`
fails if an animated skill video or a presenter video in s1 appears.
Both formats share one player: play/pause, restart, ±10s skip, draggable
progress bar, speeds 0.75×/1×/1.25×/1.5×, captions toggle (on by default;
turning captions off never hides the bear's speech bubble), narration
toggle, mute, volume, fullscreen and keyboard shortcuts (space, arrows,
C captions, M mute, F fullscreen). Seeking jumps to the scene at that
time and restarts that scene's narration from its start; pausing stops
audio and timeline together. Watched state and resume position are
stored locally.

### Presenter narration (audio fallback order)

Narration is the core of the presenter format and resolves per scene:

1. **Prerecorded file** — `public/audio/<videoId>/<sceneId>.mp3` (or `.m4a`).
   `npm run narration:manifest` scans the folder and writes
   `src/data/narrationManifest.ts` with each file's URL and measured
   duration; scenes with a file take the file's real duration.
2. **Device Hebrew voice** — browser SpeechSynthesis (`he-IL`); the player
   shows a notice that the narration is the device voice. While the bear
   speaks, the next scene waits and the bear's mouth animates in sync.
3. **Reading pace** — no audio at all: the bubble and captions show the
   narration text and scenes advance at the reading pace (minimum 4s per
   scene from text length). A scene is never silent with no text, and
   playback never blocks on audio.

`scripts/build-narration.md` lists every presenter scene's narration
line with the exact file path to record. Regenerate it after catalog
changes with `npm run narration:script`; the validator fails if any
presenter narration line is missing from it. To add recordings: record
each line from that file, save the mp3s under `public/audio/…`, run
`npm run narration:manifest`, then rebuild.

Every built-in video must meet this structure (enforced by
`npm run validate`): a hook question in the first seconds, bullet
principles in short on-screen labels with explanatory captions, one
complete worked example generated from the real question generators
(problem → step-by-step scenes → why-wrong elimination scene →
answer), a recap in new wording (never copying the bullets), and
caption-length pacing (`captionDurationMs`: ~750ms per Hebrew word
for kids, 380ms for parents, minimum 7s/3s per scene) so no scene is
silent longer than 4 seconds without a visual change (caption
karaoke highlighting changes every word; list/example scenes reveal
items within the scene). Animated child videos run 90–150 seconds,
parent videos up to 180. Stage text scales with the stage width
(`cqw` units, minimum 20px body / 26px headings at phone width).

Adding or replacing a video:

- **Built-in presenter (default for skills):** add one entry to
  `src/data/videosOutline.ts` in a non-s1 series (title, hook, bullets,
  example, practice links). Scenes, narration lines, poses, transcript
  and duration are generated from it automatically; run
  `npm run narration:script` afterwards so the recording script stays
  in sync. An entry in s1 stays animated.
- **Built-in animated (concepts only):** add the entry to the s1 series
  in `src/data/videosOutline.ts`.
- **Real recording (file):** record the video yourself (quiet room,
  Hebrew narration, worked example on screen step by step), save it as
  `public/videos/<id>.mp4` (or `.webm`) with a Hebrew WebVTT captions
  file, and set the entry's source to file type in `src/data/videos.ts`.
  If the file is missing, the player shows a friendly Hebrew message
  instead of a broken player.
- **External embed:** only after verifying a video exists, add an entry
  to `src/content/videos/external.ts` (ships empty) with a
  `youtube-nocookie.com` embed URL and full Hebrew metadata. Never
  invent video IDs or URLs. External embeds load only after a click
  and require an internet connection; everything else works offline.

## Answer audit (מפתחות והסברים נבדקים בקוד)

Every question's key and explanation is machine-checked — no hand-written
answer ships without a passing solver (§18). The solvers live in
`src/lib/solvers.ts` and recompute the answer from the question itself
(figure attributes, stem numbers, or the stored word tables); the audit
core is `src/lib/audit.ts`.

Commands:

```bash
npm run audit      # writes reports/answer-audit.md + reports/repair-queue.md
npm run validate   # fails only on CONTRADICTORY verdicts; UNDERSPECIFIED warns
```

Verdicts (§25, amending §18): every question is VALID (conditions give
exactly one answer, matching the key), UNDERSPECIFIED (conditions admit
several answers — kept in the source data, hidden from the children's
library, listed in `reports/repair-queue.md` for repair), or
CONTRADICTORY (no solution, or the key does not satisfy the conditions —
high-priority repair). The audit never deletes a question; deletion
happens only when the owner marks it in the repair queue. Solvers read
the whole stem as one system — e.g. the digit solver enumerates the
0–9 domain over all equations in the stem together.

Solver types:

- **Figural** — Latin matrices (each value once per row/column), fill
  matrices, shape cycles, growing/dot series, counting, odd-one-out,
  rotation/mirror corner transforms, paper folding (mirror offsets),
  cube-net opposite faces (cube rolling over the net), triangle and
  cube counting, lever rules, 2×2 matrices, inner/outer analogy,
  rotation-vs-mirror chirality.
- **Number series** — exact-fraction rule fitting with precedence:
  constant difference/ratio → ×m+c affine → Fibonacci → primes →
  squares+offset → alternating differences → interleaved → quadratic;
  the simplest fitting rule must reproduce every known term.
- **Arithmetic & word problems** — exact rational arithmetic (a `Fraction`
  type, no floating-point drift): expression evaluation with operator
  precedence, percents (forward/reverse/sequential), fractions, averages,
  geometry, speeds with minute conversion, work (direct/inverse/combined),
  ratios, age systems, defined operations, probability, missing numbers.
- **Logic** — height orderings by brute-force permutations; quantifier
  syllogisms by finite model checking over a 3-element domain.
- **Verbal** — analogies, synonyms/antonyms, idioms and odd-word-out are
  verified against the exported word tables (`RELATIONS`,
  `SYNONYM_PAIRS`, `ANTONYM_PAIRS`, `IDIOM_PAIRS`, `WORD_CATEGORIES`):
  the correct option must carry the stored relation and no distractor may.

Question types that rely on **stored relation labels** instead of a solver
(label present, passage/evidence checked, explanation must not claim a
different answer letter):

- **Sentence completion** (`sentences`) — each item stores its frame label
  (e.g. "כיסוי מתאים", "אמא וצעיר", "השלמת משפט (שני חסרים)").
- **Reading comprehension** (`reading`) — label "הבנת הנקרא"; the audit
  verifies the passage exists and the correct option/explanation share
  content words with it.

The audit also checks explanations: a numeric answer must be mentioned,
a matrix answer must name the required shape/fill, and no explanation may
claim a different option letter as the answer. Video worked examples are
audited with the same solvers (`videoWorkedQuestions` in
`src/data/videos.ts`), so presenter slides always use the audited answer.

Regression history: the sheet‑2 question‑15 matrix bug (answer computed
from the column only, ignoring the row) is covered by
`tests/solvers.test.ts` and an end‑to‑end test.

## Games (§19)

The games page is a level map: five Karni-topic worlds in order
(חשבון ← סדרות ← אנלוגיות ומילים ← צורות ← סולם משולב), 24 numbered
levels (each game × קל/בינוני/מאתגר) connected by a path. A level shows
its stars (0–3) and lock state; earning at least one star unlocks the
next level. Stars/unlocks persist in `localStorage`
(`karni.v1.gameLevels`). The bear stands at the current level with a
speech bubble naming the action.

Every game declares its mechanic and allowed Karni topics in
`src/games/meta.ts` (`GAME_META`), and draws questions only from the
Karni bank (`src/games/questions.ts`, seeded generators; every question
passes the §18 audit — enforced by `npm run validate`):

| Game | Mechanic | Karni topics |
| --- | --- | --- |
| זוגות זהים (`memory`) | memory (flipping pairs of bank shapes) | figures |
| מירוץ החשבון (`mathRace`) | race (track, child + computer runners, finish line; correct answers move the child runner; the computer's speed depends only on difficulty) | arithmetic |
| השלמת סדרות (`series`) | series-tap | series |
| מי לא שייך? (`oddOne`) | odd-one-out | figures |
| אנלוגיות (`analogies`) | analogy-fill | verbal |
| סולם הידע (`ladder`) | ladder (visible ladder; the bear climbs one rung per correct answer) | arithmetic, wordproblems, series, figures, verbal |
| צורות בזמן (`shapes`) | timed-shape-match | figures |
| בונים מילים (`words`) | word-builder (build the synonym/antonym partner from tiles) | verbal |

After each answer the chosen option immediately shows ✓ "צדקת!" or
✗ "לא נכון" (icon + text, not color alone; the correct option is never
highlighted during play), stays for a short configured delay
(`src/config/games.ts`: 1s correct / 1.5s wrong, never under 0.8s even
with the fast-feedback setting), then advances automatically — there is
no "הבא"/"המשך"/"דילוג" button, and a tap during the delay skips the
wait. The race runner moves only on correct answers; games with lives
lose one per wrong answer. Explanations appear only in the end-of-game
review: wrong answers first, ✓/✗ with text, audited explanations, a
wrong-only filter, score/stars/best above it, and a print summary at
`/games/print`.

To add a level: add entries to `LEVEL_ORDER` progression by extending a
game's difficulty range in `src/games/meta.ts` (worlds/game lists) and,
for a new game, add its `GAME_META` entry (mechanic + topics), its
question builder in `src/games/questions.ts` (Karni generators only),
its icon in `src/games/GameIcon.tsx`, its Hebrew name/desc/guide line in
`src/i18n/he.ts`, and its mechanic's DOM elements to
`MECHANIC_ELEMENTS`. `npm run validate` then audits its questions
automatically.

## Settings (§21)

All site settings live on one page, `/settings` ("הגדרות" at the bottom
of the sidebar menu, gear icon). The sidebar itself keeps only the
logo, menu, child's name and the offline note. Settings are stored under
`karni.v1.settings.<name>` via the helpers in `src/lib/storage.ts`
(every read/write is try/catch-safe; unavailable storage falls back to
defaults):

| Setting | Key (`karni.v1.settings.`) | Default |
| --- | --- | --- |
| Narration on/off | `narrationEnabled` | on |
| Game sounds on/off | `soundEnabled` | on |
| Speech rate (איטי/רגיל/מהיר) | `speechRate` | normal |
| Volume 0–100 | `volume` | 80 |
| Fast game feedback (§20) | `gameFastFeedback` | off |
| Video captions default | `captionsEnabled` | on |
| Force reduced motion | `reducedMotion` | off |

`migrateSettings()` runs a one-time migration from the old sidebar keys
(`narrationEnabled`, `soundMuted`, `speechRateSlow`, `gameFastFeedback`)
into the new store, leaving the old keys intact — existing choices
survive the update. Players read these defaults (narration on/off,
speech rate, video speed/captions/volume) but per-video changes do not
overwrite them, except the video volume slider which writes back to the
volume setting. "איפוס התקדמות" on the settings page opens a Hebrew
confirmation modal: by default it clears only progress keys (quizzes,
games, level stars, videos, resume, last-game review) and keeps both
the child's name and all settings; two optional checkboxes also reset
the settings or delete the name. There is deliberately no language
selector (the site is Hebrew-only).

To add a new setting: add a typed getter/setter pair in
`src/lib/storage.ts` under a new `settings.<name>` key (with a migration
branch in `migrateSettings()` if it replaces an older key), then add its
control to the matching section of `src/pages/SettingsPage.tsx`. Changes
apply immediately and show a one-second "נשמר" confirmation.

## Interface languages (§22)

The interface (menus, buttons, labels, settings, modals, 404, print
headers) is available in six languages, selectable in Settings →
הילד והתצוגה → שפה. Exam content, questions and videos stay in Hebrew
in every language (with a note on the exam list and video pages). Hebrew
is the default and source language; the sidebar stays on the physical
right in both RTL and LTR (§24), and the profile circle sits at the
physical top-left of the header.

| Code | Name (own script) | Dir | Reviewed |
| --- | --- | --- | --- |
| `he` | עברית | rtl | source |
| `en` | English | ltr | `reviewed: false` |
| `ar` | العربية | rtl | `reviewed: false` |
| `ru` | русский | ltr | `reviewed: false` |
| `fr` | Français | ltr | `reviewed: false` |
| `es` | Español | ltr | `reviewed: false` |

Unreviewed languages show "בתרגום, ייתנו שגיאות" under the selector.
The choice is stored at `karni.v1.settings.language` (default `he`);
the browser language appears only as a one-time suggestion, never as a
silent change. Missing keys fall back to Hebrew and the validator warns
about them and about unreviewed files.

To add a language: create `src/i18n/<code>.ts` exporting the same keys
as `he.ts` plus `reviewed` (`false` until a native speaker reviews it),
then add one entry to `LANGUAGES` and `TRANSLATIONS` in `src/i18n/he.ts`
and one line to the expected-dir map in `scripts/validate.ts`. No other
code changes are needed — components read strings through the live `he`
proxy, and the layout re-renders on switch.

## Accounts: profile circle and the auth server (§23)

The header has a round profile button at the top-right on every page.
Signed out it shows a silhouette with a question mark and opens the
sign-in modal (email sign-in/up, Ministry of Education, or continue
without an account). Signed in it shows the chosen picture/avatar and
opens the profile panel (name/picture/role editing, email or Ministry
provider, member-since date, progress summary, password change,
sign-out, account deletion behind a confirmation modal).

Accounts are backed by a small standalone service in `server/`
(Node + TypeScript via tsx, JSON-file database, scrypt password hashing
server-side only, httpOnly session cookies, CSRF tokens, sign-in rate
limiting, email verification and password-reset tokens delivered to an
outbox file in dev). The static site does not depend on it: signed-out
and offline use keeps working entirely in the browser, and progress
syncs per-key (last-write-wins) only when signed in and online.

```bash
cd server && npm install && npm start   # http://127.0.0.1:8787
npm run dev                              # Vite proxies /api to the service
```

Build-time configuration:

- `VITE_API_BASE_URL` — API base URL in production builds (empty in dev,
  where the Vite proxy forwards `/api`).
- Ministry SAML (§28): `MINISTRY_SP_ENTITY_ID`, `MINISTRY_ACS_URL`,
  `MINISTRY_IDP_METADATA_URL` (required), optionally
  `MINISTRY_IDP_ENTITY_ID`, `MINISTRY_IDP_SSO_URL`, `MINISTRY_IDP_CERT`.
  The Ministry sign-in button is always rendered (§28 supersedes §26).
  Pressing it redirects (same tab) to the server's
  `/api/auth/ministry/start`: when the variables above are set it sends
  a SAML AuthnRequest (state + nonce in 10-minute httpOnly cookies) to
  the Ministry identity provider, whose login page is at
  `lgn.edu.gov.il`; when they are empty it redirects to that public
  login page with no status text in the UI (a single dev-only console
  warning is logged). The callback at `/api/auth/ministry/callback`
  validates the assertion (signature, audience, issuer, timestamps,
  state, nonce), stores only the hashed Ministry identifier, and
  creates a session. Nothing Ministry-related is hard-coded except the
  single public login URL constant in `src/config/ministry.ts`.
- Server: `PORT`, `AUTH_DB_PATH`, `AUTH_OUTBOX_PATH`, `PUBLIC_BASE_URL`,
  `ALLOWED_ORIGIN`.

### לפני ההפעלה — רישום האתר כספק שירות (SP) מול משרד החינוך (§28)

Full Ministry SSO only works after the site is registered as a service
provider with the Ministry. This is an owner step, outside the code:

1. Send a written registration request to the Ministry of Education
   (via the school system's contact / the Ministry team that owns
   central SSO — ask the school system's technology contact which team
   handles service-provider registration, sometimes called the
   "אגף תקשוב" / central login team) asking to register this site as
   an SAML service provider.
2. Provide: the site's public address, the SP entity ID to use, and the
   assertion consumer service URL
   (`https://<your-domain>/api/auth/ministry/callback`).
3. Receive from the Ministry: the SP entity ID confirmation, the IdP
   metadata URL, and (if not published in metadata) the IdP entity ID,
   SSO URL and signing certificate.
4. Set the `MINISTRY_*` environment variables on the server (see above)
   with the issued values — never commit them to the repository.
5. Until registration is complete the variables stay empty: the button
   still appears and redirects to the public Ministry login
   (`lgn.edu.gov.il`), and only the return step waits for the real
   values. That is expected.

Privacy rules: passwords are never stored on the client; child profiles
are created under a parent/guardian account and carry no email of their
own; no birth dates are collected (age group only); local signed-out
progress is imported into the account only after an explicit one-time
"כן" prompt. See the in-site `/privacy` page.

## Adding content

- New review sheet: add one entry in `src/data/content.ts`.
- New exam: add one entry; composition comes from `examConfig`.
- New reading story: append to `readingStories` in `src/data/reading.ts`
  (exactly 10 questions, one correct each).
- New game: add it under `src/games/` and register it in the games hub + route table.

Run `npm run validate` after any content change.

## Assumptions

- Content is generated deterministically in code (seeded); the same seed
  produces the same quizzes on every visit and deployment.
- No question is reused across quizzes.
- Exam timer default is 90 minutes (`defaultExamMinutes`); the real length
  and chapter composition of the grade-6 Torah & Science entry exam should
  be verified against the official Ministry/school description when available.
  The two tracks here (reading & mathematics; advanced thinking chapters)
  follow the general Karni chapter structure for this age group.
- Hand passages are reserved for exams (6) and anchor reading sheets (2);
  generated passages fill the remaining reading volume.
- Progress is stored in the browser (`localStorage`) and, when signed
  in, synced to the account server (§23/§29); the site also works
  fully offline while signed out.
- §31/§41 age mapping (default, pending owner approval) — dropdown
  values are exactly `7-8, 9, 10, 11, 12, 13, 14` (`src/config/ages.ts`):
  - `7-8`: track stage A (reading + arithmetic), difficulty 1.
  - `9`: stage A plus stage B verbal/figural chapters, difficulty 1.
  - `10`–`11`: track stage B (`שלב ב'`), difficulties 1–2, all §31.2
    chapters.
  - `12`–`13`: track `כניסה לז׳–ט׳`, difficulties 2–3, all §31.2 chapters.
  - `14`: same `כניסה לז׳–ט׳` track, difficulty 3. §41 removed the
    English chapter from every age group: no English-language items
    anywhere, exam cards are named "מבחן כניסה לז׳–ט׳ 1..6" (100
    questions, 90 minutes), and the removed items stay in the bank
    marked REMOVED-BY-OWNER-RULE and listed in
    `reports/repair-queue.md`. Single-letter math variables
    (A, B, x, y…) in equations stay allowed (`src/config/allowedLatin.ts`).
  Every age group maps to at least 15 review sheets and 3 exams of
  exactly 100 questions (enforced by the validator).
- §31.2/§41 structure source: content for ages 9–14 follows the chapter
  structure of the Karni grades 7–9 sample (quantitative, verbal,
  figural, mechanical reasoning) in structure only; every item is
  original. (§41 removed the sample's English chapter.)
- Lev institute (מכון לב) admission: the stated purpose of the older
  content is admission to the Lev institute, but no Lev syllabus,
  dates, scoring, or rules are implemented here. They will be added
  only from an official source the owner provides (sample, syllabus,
  or institute description); until then the Karni grades 7–9
  structure above is used and listed here as the working assumption.
- §37 working assumptions (agent decisions made without asking, most
  conservative choice applied and recorded here):
  - Production email verification is auto-verified
    (`REQUIRE_EMAIL_VERIFICATION=false` on Vercel) until a mail
    provider is configured; dev/test flows still use verification
    tokens via the outbox (§23/§29).
  - §30: per-deployment Vercel URLs are immutable snapshots and are
    never re-pointed; the short address and the project production
    domain always serve the current production build (verified by
    `npm run smoke:prod`). Details in `reports/deployment.md`.
  - §34: explanations of MALFORMED and UNDERSPECIFIED questions are
    cleared in the built bank (the questions themselves are kept,
    hidden, and queued); the author writes the repaired item plus
    its explanation. Difficulty sheet labels (§36) are computed from
    measured scores: currently no sheet reaches the level-3 average
    band, so sheets 13–18 display as בינוני (see
    `reports/difficulty-audit.md` for every sheet and swap).
  - §31.6/§41 tone: mechanics/variable items use a neutral tone by
    construction; the pre-existing presenter videos are shared across
    ages unchanged. English items were removed by §41 (see above).
  - §39 first-visit tour: the flag lives in
    `karni.v1.visit.seenTour` (local) and on the account profile when
    signed in. Clearing browser storage makes the next visit count
    as a first visit again (tour panel shows once more) — expected.
  - §40: the settings narration toggle is the only narration control
    (videos, presenter, games, read-aloud buttons). As part of the
    single-control rule the player's mute button/keyboard shortcut
    were removed; loudness is the volume slider (synced with the
    settings slider), disabled with its Hebrew label while narration
    is off in settings.
  - §38 premise vs solver (§37.2 priority: §18 outranks §38 on the
    key): in the current bank, sheet-combined-2 question 15 is the
    circle/diamond/pentagon matrix whose unique solver answer is ג
    (diamond) — there is no triangle option and option ד is a heart.
    The key therefore stays solver-confirmed (ג, never ב); the
    stem's rule statement was removed (§38.2/38.4 validator rules
    are enforced against the solver's unique answer).
  - §56 content sets: every quiz/question/video carries
    `contentTrack: 'karni' | 'gifted'` (the library filter field,
    §56.1; `contentSetOfTrack` in `src/config/exam.ts`). §56
    supersedes the §54 gifted pool: the §54-generated gifted sheets/
    exams and reports sheet were removed from the builder (the bank
    is back to the pre-§54 Karni set, all `contentTrack: 'karni'`),
    and the Gifted set stays EMPTY until the owner provides the
    chapter list and samples — marked "נדרש מידע מהמכון" in
    `reports/content-review.md` (§56.2/§56.5). §57 adds a provisional
    chapter map — זמני, ממתין לאישור מהמכון (`src/config/gifted.ts`, 21 chapters across verbal/
    quantitative/figural) learned from the STRUCTURE only of two
    reference samples — grade-6 Gaonchik and grade-7 Noam, both
    recorded in `reports/content-review.md` as "reference only"
    (neither is Lev; both are all-rights-reserved, so no question,
    figure, option or explanation is copied or paraphrased). The map
    is marked זמני, ממתין לאישור מהמכון: §60 allows only original
    items modeled on the samples' STRUCTURE (§62 now builds them
    without waiting for confirmation, all labeled provisional);
    no publisher permission is recorded for either sample, the
    100-question length decision stays open ("נדרש החלטת הבעלים"),
    and a similarity guard (`src/lib/similarity.ts`, hashed 8-word
    shingles, >30% overlap fails) runs with fingerprints kept
    outside the product. The Gifted set (§62) has 3×100 exams, 21
    single-chapter sheets, 6 presenter videos and gifted-seeded
    games — all solver-checked, none sharing a stem/id with Karni.
    Until the
    owner confirms the institute, chapter names, per-chapter counts,
    time limit and answer format (§57.4), the Gifted set stays empty.
    No Karni item is
    copied into the Gifted set and vice versa; the §56 validator
    fails on any shared stem/id. In the Gifted view the library,
    games and videos show only the empty state ("התוכן יתווסף
    בקרוב.") plus the process section and the switch box; the
    Karni view is unchanged. (The now-unused gifted verbal pairs in
    `src/lib/generators.ts` and `generateVerbalGifted` stay in code
    for the future owner-confirmed pool; nothing generates from them.)
  - §54/§55 rebrand: the site name is "מבחני המחוננים" (`SITE_NAME`
    in `src/config/site.ts`, also `examConfig.siteName`); the home
    heading/box/process texts are Hebrew-only strings (the rest of
    the interface keeps its §22 languages). §55 supersedes the §54
    home controls: one switch box at the top-left of the hero (the
    only home switch), middle heading exactly "מתכוננים למבחני
    המחוננים" in both views (no "אתם"), no old subtitle/buttons, and
    the "איך מתקבלים?" section only in the Gifted view. The site
    track switch is stored at `karni.v1.settings.track`
    (`getSiteTrack`/`setSiteTrack` in `src/lib/storage.ts`), default
    Karni (general); the settings page shows/sets the current view.
    In Lev mode the exams/review pages show the מבחן קרני,
    מבחן מחוננים and תעודות areas, videos are filtered to the
    general/stage-b libraries, and games to worlds drawing Lev
    chapters; hidden content stays in the bank (§25). The gifted
    library is built compliant with §§36/48 by construction (levels
    2–3 exam plans, two-operation arithmetic); §48/§51/§52 scopes
    are unchanged. The admission-process text and anything depending
    on institute details are listed in `reports/content-review.md`
    as pending institute confirmation; the legal note is in
    `reports/seo-setup.md`. Brand names in the non-Hebrew interfaces
    are natural translations of the new name.
  - §52 Q73: the screenshot stem "× 9 □ + 49 = 13" is not in the
    bank verbatim (stored q-73 is "9 × □ + 13 = 49" = 4, parseable).
    Per the §48.1/§51.3 precedent, q-73 is hidden from exam-a-1 and
    replaced under §52 as worded (neither reading — □ = −4 /
    □ = 62/9 — is among the options 8/4/14/5); the malformed-pattern
    detector (`isMalformedPlaceholderEquation` in `src/lib/audit.ts`)
    now flags operator-led or repeated-placeholder equations as
    MALFORMED bank-wide, and no other bank item matches it.
  - §51 level repair: "difficulty below level 2" is applied to the
    authored level field (`question.difficulty < 2`), the same field
    the §48 repair already used for its replacements. The measured
    §36 score bands label whole sheets by their average (§36.3);
    individual reading items structurally score 2–3 under the current
    weights, so a literal per-item score-band reading would hide 70
    of exam-a-1's 100 items (including the whole reading chapter)
    with no possible level-2 reading replacement. Conservative
    choice: hide authored-level-1 items (whole passage groups are
    replaced by generated level-2 passages of the same size) and
    every single-operation arithmetic item in ages 12–14 exams;
    hidden items stay in the bank and are listed in
    `reports/repair-queue.md` (`section51HiddenItems`). The §51.3
    screenshot stems ("3 − 3 × 3", "1000 + 884", "20 + 11") are not
    in the current bank verbatim (q-61's stored stem is
    "3 × 3 − 3"); §51.3 verdicts are recorded in
    `reports/answer-audit.md` and covered by unit tests, and q-61 is
    hidden and replaced under §51.2.

## Sources

Structure/style references only — all questions and passages are original.
See `PLAN.md` section 11 for the official Ministry sources to verify against.
