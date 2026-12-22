# Bugs (§49)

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
