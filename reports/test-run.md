# Test run trace (§58.1, §59.1, §64)

Suites are reported separately — never combined into one number.
Skipped tests are listed by name with a reason and never counted
as passed (§64.1). Raw outputs: `reports/runs/` (timestamp + commit
in each filename, §64.2).
(Reference to the §57 chapter map: זמני, ממתין לאישור מהמכון.)

Latest raw runs (2026-12-31 15:56, commit `0703d93` — §75 3D dressing room):

- Unit: `reports/runs/20261231-155651-0703d93-unit.txt` — summary:
  "Test Files 52 passed (52); Tests 337 passed (337)".
- E2E local: `reports/runs/20261231-155754-0703d93-e2e-local.txt` —
  summary: "27 skipped; 47 passed (4.8m)".
- Smoke: `reports/runs/20261231-160401-0703d93-smoke.txt` — summary:
  "SMOKE OK: both addresses serve the same build".
- E2E production: `reports/runs/20261231-160409-0703d93-e2e-prod.txt`
  — summary: "27 passed (2.5m)".
- Validator: 4010 questions, 43 passages, 106 quizzes; 0 errors.
- Audits: 3978 checked (3957 VALID, 21 UNDERSPECIFIED, 0 CONTRADICTORY,
  0 MALFORMED).

### Skipped tests in the latest local E2E run (§64.1)

27 skipped, 0 failed, 47 passed. All 27 skips are the production
specs in `tests/e2e/prod.spec.ts` (`test.skip` unless
`KARNI_PROD_E2E=1`); every one of them ran and passed in the
production suite above (27 passed), so none is counted in the local
pass total. Names (as listed in the raw run):

1. prod §39: first-visit tour panel on karni5, dismiss persists, settings replays
2. prod §40: narration OFF in settings silences the tour video (captions only)
3. prod §41: each renamed grades 7-9 exam has no English words, and a variable equation renders
4. prod §46: exam pause stops the clock and removes questions from the DOM
5. prod §47: scratch area draws, pauses hidden, resumes with content, review excludes it
6. prod §48: exam-a-1 hides Q44/Q45 stems and arithmetic is two-operation
7. prod §49: scratch area does not cover options and drawing never selects
8. prod §50: exam-a-1 expressions render as isolated LTR blocks
9. prod §51: exam-a-1 has 100 items and Q61 is a level-2+ replacement
10. prod §52: exam-a-1 Q73 malformed equation is hidden, exam keeps 100
11. prod §53: only=1 shows one question with its own explanation and video button
12. prod §62: Gifted view shows real exams, sheets, videos and games, no placeholder
13. prod §55: home switch box toggles Gifted/Karni and the choice survives reload
14. prod §66: clean titles, ≥10 exams per track, interleaved games
15. prod §67: sidebar badge under logo switches with track, incl. mobile drawer
16. prod §68: sheet-gifted-1 stems have no rule leaks or internal numbering
17. prod §69/§70: clean bear bubble and Gifted defined-operation level-1 tag
18. prod §70: Karni and Gifted game maps are completely distinct
19. prod §71: adventure map + race stage render on karni5
20. prod §72: dress-up room saves outfit and the map bear updates
21. prod §73: character button by profile, same bear across tracks
22. prod §74: royal kit equips from thumbnails and shows on the bear
23. prod §65: dress-up picker saves a human outfit that survives reload
24. prod §66: 3D character drags, switches, wears a shirt, rotates, saves and reloads on karni5
25. prod: one question on a review sheet works at https://karni5.vercel.app
26. prod: one question on a review sheet works at https://karni-exam-prep.vercel.app
27. prod dress-up room: drag, 360° turn, 45° arrows, bear→human, clothing isolation, remove, save+reload — screenshots

Previous raw runs (2026-12-29 15:24, commit `a9bd166`):

- Unit: `reports/runs/20261229-152446-a9bd166-unit.txt` — summary:
  "Test Files 38 passed (38); Tests 265 passed (265)".
- E2E local: `reports/runs/20261229-152446-a9bd166-e2e-local.txt` —
  summary: "15 skipped; 35 passed (2.7m)".
- Smoke: `reports/runs/20261229-152446-a9bd166-smoke.txt` — summary:
  "SMOKE OK: both addresses serve the same build".
- E2E production: `reports/runs/20261229-152446-a9bd166-e2e-prod.txt`
  — summary: "15 passed (1.1m)".

## Skipped tests in the local E2E run (§64.1)

15 skipped, 0 failed, 35 passed. Every skip below is a production
spec from `tests/e2e/prod.spec.ts` (in-file `test.skip` unless
`KARNI_PROD_E2E=1`); each runs in the production suite above instead
of being dropped:

1. prod §39: first-visit tour panel on karni5, dismiss persists, settings replays
2. prod §40: narration OFF in settings silences the tour video (captions only)
3. prod §41: each renamed grades 7-9 exam has no English words, and a variable equation renders
4. prod §46: exam pause stops the clock and removes questions from the DOM
5. prod §47: scratch area draws, pauses hidden, resumes with content, review excludes it
6. prod §48: exam-a-1 hides Q44/Q45 stems and arithmetic is two-operation
7. prod §49: scratch area does not cover options and drawing never selects
8. prod §50: exam-a-1 expressions render as isolated LTR blocks
9. prod §51: exam-a-1 has 100 items and Q61 is a level-2+ replacement
10. prod §52: exam-a-1 Q73 malformed equation is hidden, exam keeps 100
11. prod §53: only=1 shows one question with its own explanation and video button
12. prod §62: Gifted view shows real exams, sheets, videos and games, no placeholder
13. prod §55: home switch box toggles Gifted/Karni and the choice survives reload
14. prod: one question on a review sheet works at https://karni5.vercel.app
15. prod: one question on a review sheet works at https://karni-exam-prep.vercel.app

Reason (all 15): production-only — they target the live deployment
and run under `npm run test:e2e:prod` with `KARNI_PROD_E2E=1`
(15 passed there). None is counted in the local pass total.

| Suite | Tests | Passed | Skipped | Reads from |
| --- | --- | --- | --- | --- |
| Unit (`npm test`) | 337 | 337 | 0 | shared (+ Karni items; Gifted set contributes items) |
| E2E local (`npm run test:e2e`) | 74 | 47 | 27 (production-only specs skip locally) | shared (Karni flows + Gifted empty-state) |
| Production smoke (`npm run smoke:prod`) | 2 domains | 2 | 0 | shared (both production addresses) |
| Production e2e (`npm run test:e2e:prod`) | 27 | 27 | 0 | shared |
| Validator (`npm run validate`) | 1 run | passed (0 errors) | 0 | Karni + shared; Gifted guards (§56/§57/§58 blocks) |

Count change 232 → 236: four `tests/section58.test.ts` verification
tests were added in §58 (test-run trace, provisional marker,
deployment record, bugs entry); no test was removed or split.
Count change 236 → 237: one §59 assertion test was added to
`tests/section58.test.ts` (per-suite table + probe labels +
screenshots exist); the four §57 probes were only re-labeled, not
added or removed.
Count change 237 → 243: six `tests/section60.test.ts` tests were
added in §60 (similarity guard ×2, unverifiable-key ×1, records ×3);
no test was removed.
Count change 243 → 247: four `tests/section61.test.ts` tests were
added in §61 (one per empty Gifted page); no test was removed.
Count change 247 → 256: nine `tests/section62.test.ts` tests were
added in §62 (content minimums, view filtering, answer-and-check);
the §54–§57/§61 tests were updated in place, none removed.
Count change 256 → 265: nine `tests/section63.test.ts` tests were
added in §63 (one probe per item type + defaults/targets); no test
was removed.
Count change 265 → 269: four `tests/section64.test.ts` tests were
added in §64 (raw runs present, skips named, originality sample,
canonical record); no test was removed.
Count change 269 → 273: four `tests/section65.test.ts` tests were
added in §65 (mixed 20-question sheets, no provisional UI text,
answer-and-score out of 20); §62 tests were updated in place.
Count change 273 → 281: eight `tests/section66.test.ts` tests were
added in §66 (clean titles, ≥10 exams/track, per-track progress,
interleaved map); no test was removed.
Count change 281 → 284: three `tests/section67.test.ts` tests were
added in §67 (sidebar badge per track, immediate update, no Latin).
Count change 284 → 289: five `tests/section68.test.ts` tests were
added in §68 (rule leaks, numbering, neutral stems, dots match).
Count change 289 → 293: four `tests/section69.test.ts` tests were
added in §69 (bear bubble text, per-track topic tags).
Count change 293 → 297: four `tests/section70.test.ts` tests were
added in §70 (separate maps, disjoint pools, per-track rendering);
§69 tag expectations were updated in place to the §70 map tags.
Count change 297 → 301: four `tests/section71.test.ts` tests were
added in §71 (adventure map, race progress, ladder rungs, stages).
Count change 301 → 305: four `tests/section73.test.ts` tests were
added in §73 (button placement, shared bear, summed stars).
Count change 305 → 309: four `tests/section74.test.ts` tests were
added in §74 (10+ per category, thumbnails, royal kit, migration).
Count change 301 → 304: three `tests/section72.test.ts` tests were
added in §72 (outfit persistence + layers, locked items, star unlocks).
Count change 318 → 327: nine `tests/section66dressup3d.test.ts` tests
were added in §66 (rotation drag/release/45°/360°, GLB size+parts,
one-character switch + bear disposal, clothing part attachment,
incompatible clothing, single-slot replacement); the old §65 rotation
test in `tests/section65dressup.test.ts` was replaced in place by the
§66.6 no-WebGL fallback test (file stays at 6 tests).
Count change 327 → 337: ten `tests/section-dressup-room.test.ts` tests
were added in §75 (drag, 45° arrows, full-turn 360° control, model
parts + hat anchor, one-character switch + bear disposal, incompatible
clothing, category isolation manager+page, none/remove for every
category, Hebrew-only catalogs, save + remount restore without
changing stars/profile); no test was removed.

## Unit suite by file and set (§58.1)

Set key: **Karni** = reads only the Karni content set; **Shared** =
shared code with no set-specific content; **Empty-gifted** = asserts
the Gifted set is empty / filters by view (reads zero Gifted items
by design). Counts (232 at §57; §65-dressup added 6 → 318; §66-3D added 9
`tests/section66dressup3d.test.ts` → 327; §75 dress-up room added 10
`tests/section-dressup-room.test.ts` → 337).
+4 from §58, +1 from §59, +6 from §60, +4 from §61, +9 from §62,
+9 from §63, +4 from §64, +4 from §65, +8 from §66, +3 from §67,
+5 from §68, +4 from §69, +4 from §70, +4 from §71, +3 from §72,
+4 from §73, +4 from §74 = 312.

| File | Tests | Reads from |
| --- | --- | --- |
| tests/ages31.test.ts | 11 | Karni |
| tests/api.test.ts | 19 | Shared (auth API) |
| tests/auditVerdicts.test.ts | 7 | Karni (+ synthetic) |
| tests/auth.test.ts | 11 | Shared (auth UI) |
| tests/content.test.ts | 6 | Karni |
| tests/difficulty.test.ts | 4 | Karni (difficulty) |
| tests/examDifficulty48.test.ts | 5 | Karni |
| tests/examPause.test.ts | 4 | Karni (exam-a-1 pause) |
| tests/explanation.test.ts | 9 | Shared (synthetic questions) |
| tests/finalLetters.test.ts | 4 | Shared |
| tests/games.test.ts | 18 | Karni (game generators) |
| tests/gamesFlow.test.ts | 7 | Karni (game flow) |
| tests/i18n.test.ts | 5 | Shared (interface languages) |
| tests/mathText.test.ts | 7 | Karni (exam-a-1 stems) |
| tests/narration.test.ts | 4 | Shared |
| tests/narrator.test.ts | 7 | Shared |
| tests/reviewLock.test.ts | 3 | Karni |
| tests/scoring.test.ts | 4 | Shared |
| tests/scratchLayout49.test.ts | 2 | Karni (exam player) |
| tests/scratchPad.test.ts | 3 | Shared (scratch component) |
| tests/section51.test.ts | 6 | Karni (exam-a-1) |
| tests/section52.test.ts | 6 | Karni (exam-a-1) |
| tests/section53.test.ts | 5 | Karni (exam-a-1) |
| tests/section54.test.ts | 9 | Empty-gifted + Karni (view defaults, filtering, Q9 regression) |
| tests/section55.test.ts | 5 | Shared (switch box) + Empty-gifted |
| tests/section56.test.ts | 9 | Empty-gifted (set separation, empty views) |
| tests/section57.test.ts | 7 | Empty-gifted + Shared probes (see below) |
| tests/section58.test.ts | 5 | Shared (verification artifacts) |
| tests/section60.test.ts | 6 | Shared (similarity guard + solver verdicts; probes only) |
| tests/section61.test.ts | 4 | Gifted (real-content pages, no placeholder) |
| tests/section62.test.ts | 9 | Gifted (minimums, filtering, answer-and-check) |
| tests/section63.test.ts | 9 | Shared probes + Gifted (item types, defaults, targets) |
| tests/section64.test.ts | 4 | Shared (evidence artifacts) |
| tests/section65.test.ts | 4 | Gifted (mixed 20-question sheets, clean UI) |
| tests/section66.test.ts | 8 | Both sets (titles, exams, per-track games, interleaving) |
| tests/section67.test.ts | 3 | Shared (sidebar badge per track) |
| tests/section68.test.ts | 5 | Both sets (stem cleanliness) |
| tests/section69.test.ts | 4 | Both sets (bear bubble, topic tags) |
| tests/section70.test.ts | 4 | Both sets (separate maps, disjoint pools) |
| tests/section71.test.ts | 4 | Both sets (interactive stages, adventure map) |
| tests/section72.test.ts | 3 | Shared (bear outfit persistence + unlocks) |
| tests/section73.test.ts | 4 | Shared (character button, shared bear, summed stars) |
| tests/section74.test.ts | 3 | Shared (full-body bear, thumbnails, royal kit) |
| tests/section65dressup.test.ts | 6 | Shared (picker, fallback static preview, brands, locks, saving) |
| tests/section66dressup3d.test.ts | 9 | Shared (3D rotation controller, GLB models, switching/disposal, clothing parts) |
| tests/section-dressup-room.test.ts | 10 | Shared (dress-up room UI, 360° turn, none options, models, save/restore) |
| tests/settings.test.ts | 6 | Shared (settings store) |
| tests/sidebar.test.ts | 4 | Shared (layout) |
| tests/siteTour.test.ts | 4 | Shared |
| tests/solvers.test.ts | 11 | Karni (+ synthetic) |
| tests/storage.test.ts | 8 | Shared (storage) |
| tests/videoTimeline.test.ts | 12 | Karni (videos) |
| **Unit total** | **337** | |

## §59.2 — the four "checks provisional map" tests

The four tests in `tests/section57.test.ts` whose names start with
"checks provisional map:" exercise shared generators on synthetic
items. Confirmed by reading the file: none of the four imports or
reads any Gifted-set item (the set is empty); they audit only the
synthetic items they generate in-test. They are therefore labeled
as provisional-map checks and are **not** counted in any Gifted-set
total. Gifted-set item coverage: **0 items, 0 tests**.
