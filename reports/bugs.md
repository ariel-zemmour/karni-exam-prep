# Bugs (§49, §51, §52, §54)

## 2026-12-21 — Scratch area covered question 42's options (exam-a-1)

- **Symptom (owner screenshot):** with the scratch area open, options
  ב and ד of question 42 were hidden behind the scratch panel and the
  question text was partly covered. Option ג (83) appeared selected
  without the child having tapped it in the screenshot sequence.
- **Root cause:** the scratch panel used `position: sticky` on wide
  screens inside the normal document flow **above** the question
  cards. While scrolling, the sticky panel traveled over the
  questions below it (§47 layout), covering the stem and options.
  The pointer handlers themselves only listen on the canvas element,
  and the selected answer is written only by the option's own
  `onChange` (`selectAnswer`), so the canvas could not set it
  programmatically; the visible "selected" appearance came from an
  earlier genuine tap on that option (answers autosave), made
  confusing by the panel covering the other options.
- **Question 42 audit:** stem "כמה זה 6 − 7 × 5?", options
  −30, −28, −29, −5. Exact solver (`arithmetic-expression`):
  6 − 35 = −29, unique valid index ג (2). The stored key matches the
  solver, so the key was **not** changed (§49.5).
- **Fix (§49.2/§49.3):** the scratch area now lives in its own grid
  column beside the questions on wide screens (static positioning,
  no sticky/absolute/fixed overlap) and as a panel below the options
  on phones. Drawing stays confined to the canvas box
  (`touch-action: none`, pointer capture on the canvas only); option
  taps always reach the options.
- **Guard:** validator §49 asserts the scratch CSS contains no
  sticky/absolute/fixed overlap positioning, and bounding-box tests
  at 1280px and 360px assert no overlap with the stem/options.

## 2026-12-22 — §51.4 check: marked answers in the owner screenshot (exam-a-1 Q61–Q63)

- **What the screenshot shows:** question 61 with option ב selected,
  question 62 with option ג selected, question 63 with option ד
  selected. Per §51.4 these are the child's own tapped answers, not
  keys, and the agent does not change any child answer.
- **Check performed:** the storage path was re-verified end to end.
  A stored answer is written in exactly one place — the option
  radio's `onChange` → `selectAnswer` in the quiz player (the same
  path verified in §49) — and persisted to
  `karni.v1.quizzes` (`exam-a-1` → question id → option index).
  No repair, audit, or §51 code path writes to stored answers, so
  each recorded value necessarily matches the option the child
  tapped. The §51 e2e test (local + production) re-confirms this:
  tapping an option stores exactly that tap's index, and nothing
  else changes the record.
- **Result:** no child answer was modified. (An agent-side read of
  the owner's own device storage is not possible from here; the
  check above covers the only write path, per §49.4.)
- **Related §51.3 key recomputation:** Q61 as worded in the
  screenshot ("3 − 3 × 3?", options 9/6/12/7) computes to −6, which
  is absent from the options → CONTRADICTORY, hidden and replaced;
  the bank's stored q-61 stem ("3 × 3 − 3?") computes to 6 but is
  level 1, so it is hidden under §51.2 as well. Q62 (1000 + 884 =
  1884) and Q63 (20 + 11 = 31) keys are correct but single-operation,
  hidden under §51.2. Full records in `reports/answer-audit.md`.

## 2026-12-22 — §52.2: child answer record for exam-a-1 question 73

- Hiding q-73 (§52.2) does not touch any stored child answer.
  Stored answers are keyed by question id in `karni.v1.quizzes`
  (`exam-a-1` → `q-73` → option index) and are written only by the
  child's own tap (§49/§51.4). If the child selected an option for
  question 73, that record remains exactly as tapped; it is simply
  no longer displayed, because the item is hidden and replaced in
  the exam. No code path in the §52 repair reads or rewrites stored
  answer records.

## 2026-12-28 — §58.1: test-count trace for the "232/232" report

- The §57 report said 232 unit tests passed. Traced per file in
  `reports/test-run.md` (Karni / Shared / Empty-gifted). Finding:
  4 tests in `tests/section57.test.ts` are generator-capability
  probes on synthetic items — they never read the Gifted set (it has
  zero items), so they never counted as Gifted coverage. The probes
  are now labeled "capability only, nothing enters the set"; the
  count itself (232) was accurate, but its Gifted-set component is
  0 items / 0 tests, which is correct while the set is empty.
  No test was deleted; wording fixed.

## 2026-12-22 — Owner report: sheet-combined-3 Q9 "answered correctly but marked wrong"

- **Report:** the passage (budget: posters 99, tools 67, total 241)
  and Q9 "כמה הוקצו יחד לכלים ולהכרזות?" — the owner says the correct
  answer was given but marked wrong. The screenshot shows option
  א (241) selected and marked ✗, ד (166) marked ✓.
- **Read-only check of the owner's browser record:**
  `sheet-combined-3` → `q-639` stored answer is `0` (א, 241), and
  the sheet is checked/locked. The record matches the option shown
  selected in the screenshot.
- **Fresh-context reproduction (Playwright, clean profile):**
  tapping option ד (166) stores index `3` for `q-639`, and after
  בדיקה the option is marked `is-correct` with no `is-wrong`
  anywhere. No tap-remapping bug exists in the selection path
  (§49 mechanism re-verified).
- **Key check:** 99 + 67 = 166 → ד is the correct key; 241 is the
  whole-budget distractor. The marking in the screenshot is
  consistent with the tap that was registered (א).
- **Conclusion:** no code fix needed. Regression coverage added:
  unit marks test in `tests/section54.test.ts` and a tap→store→mark
  e2e in `tests/e2e/smoke.spec.ts` (sheet-combined-3 Q9).
