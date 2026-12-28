# Test run trace (§58.1)

(Reference to the §57 chapter map: זמני, ממתין לאישור מהמכון.)

Run reported for §57: `npm test` — 232 passed (33 files), plus
`npm run test:e2e` 34 passed and production e2e 14 passed.
Set key: **Karni** = reads only the Karni content set (contentTrack
'karni'); **Shared** = shared code (storage, i18n, scoring, UI
mechanics) with no set-specific content; **Empty-gifted** = asserts
the Gifted set is empty / filters by view and therefore reads zero
Gifted items by design. Counts per file from `npx vitest list`.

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
| tests/section57.test.ts | 7 | Empty-gifted + Shared probes (see note) |
| tests/settings.test.ts | 6 | Shared (settings store) |
| tests/sidebar.test.ts | 4 | Shared (layout) |
| tests/siteTour.test.ts | 4 | Shared |
| tests/solvers.test.ts | 11 | Karni (+ synthetic) |
| tests/storage.test.ts | 8 | Shared (storage) |
| tests/videoTimeline.test.ts | 12 | Karni (videos) |
| **Total** | **232** | |

## §58.1 finding on section57.test.ts

4 of the 7 tests in `tests/section57.test.ts` are capability probes
(analogy / sentence / figural / gifted-verbal generators producing a
valid single-answer MC item). They run the SHARED generators on
synthetic items; they do **not** read any Gifted-set item, because
the Gifted set has zero items. They therefore never counted toward
Gifted-set coverage — the earlier report wording ("Gifted item
types each produce a valid MC item") described generator capability,
not set coverage. The file now marks these probes explicitly as
"capability only, nothing enters the set", and the 3 remaining tests
assert the map structure and the empty set. No count was inflated:
232 = 225 Karni/Shared tests + 7 (§57: 3 empty-set/map + 4
generator-capability probes). See `reports/bugs.md` (§58.1).

Gifted-set item coverage: **0 items, 0 tests** — correct while the
set is empty (§56.5/§57.4).
