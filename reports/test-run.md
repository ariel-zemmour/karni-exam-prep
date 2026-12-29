# Test run trace (§58.1, §59.1)

Suites are reported separately — never combined into one number.
(Reference to the §57 chapter map: זמני, ממתין לאישור מהמכון.)

| Suite | Tests | Passed | Skipped | Reads from |
| --- | --- | --- | --- | --- |
| Unit (`npm test`) | 265 | 265 | 0 | shared (+ Karni items; Gifted set contributes items) |
| E2E local (`npm run test:e2e`) | 48 | 34 | 14 (production-only specs skip locally) | shared (Karni flows + Gifted empty-state) |
| Production smoke (`npm run smoke:prod`) | 2 domains | 2 | 0 | shared (both production addresses) |
| Production e2e (`npm run test:e2e:prod`) | 14 | 14 | 0 | shared |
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

## Unit suite by file and set (§58.1)

Set key: **Karni** = reads only the Karni content set; **Shared** =
shared code with no set-specific content; **Empty-gifted** = asserts
the Gifted set is empty / filters by view (reads zero Gifted items
by design). Counts from `npx vitest list` at the §57 run (232);
+4 from §58, +1 from §59, +6 from §60, +4 from §61, +9 from §62,
+9 from §63 = 265.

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
| tests/settings.test.ts | 6 | Shared (settings store) |
| tests/sidebar.test.ts | 4 | Shared (layout) |
| tests/siteTour.test.ts | 4 | Shared |
| tests/solvers.test.ts | 11 | Karni (+ synthetic) |
| tests/storage.test.ts | 8 | Shared (storage) |
| tests/videoTimeline.test.ts | 12 | Karni (videos) |
| **Unit total** | **265** | |

## §59.2 — the four "checks provisional map" tests

The four tests in `tests/section57.test.ts` whose names start with
"checks provisional map:" exercise shared generators on synthetic
items. Confirmed by reading the file: none of the four imports or
reads any Gifted-set item (the set is empty); they audit only the
synthetic items they generate in-test. They are therefore labeled
as provisional-map checks and are **not** counted in any Gifted-set
total. Gifted-set item coverage: **0 items, 0 tests**.
