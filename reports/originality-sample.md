# Originality sample — hand check (§64.3)

10 Gifted-set items sampled at random (seeded pick from the built
set, 2026-12-29). For each: the closest reference item by chapter
type and why this item is original. The validator's string guard
(§60.5, hashed 8-word shingles, >30% fails) cannot detect a close
rewrite with the same structure and numbers, so this hand check
looks for exactly that: same numbers + same option pattern + same
wording pattern as a reference item. Reference texts are not stored
in the product; comparisons are against the samples' known
structure/types only (§57.2/§60.2), never copied wording.

1. **q-8960 (percentages/arithmetic)** — "כמה זה 24 + 44 × 4?" →
   200 (א). Closest reference type: two-step arithmetic. Original:
   numbers (24, 44, 4) and option set (200/72/201/272) are generated;
   no reference stem, numbers or key is reused.
2. **q-7421 (rate-and-work/mechanics)** — lever 12 kg at 2 m vs
   43 kg at 3 m → right side down (ג). Closest type: mechanics
   balance. Original: masses/distances generated; the solver
   recomputes torque (24 vs 129) — key derived, not copied.
3. **q-16270 (belt-speed chapter, mechanics item)** — lever 26 kg
   at 2 m vs 47 kg at 4 m → right down (ג). Original: generated
   numbers; torque 52 vs 188 from the stem itself.
4. **q-11750 (number-series)** — 3, 82, 9, 87, 15, □ → 92 (ב).
   Closest type: alternating series. Original: generated terms and
   rule (+79/−73 pattern from own numbers); options generated.
5. **q-12679 (input-output-table/arithmetic)** — □+△=37, □−△=11 →
   product 312 (ד). Original: generated pair (24, 13); solver
   derives both unknowns from the stem equations.
6. **q-11314 (shape-series-rotation chapter, series item)** —
   8, 90, 11, 102, 14, □ → 114 (ג). Original: generated terms
   (interleaved +3/+12); no reference series reused.
7. **q-7422 (belt-speed chapter, mechanics item)** — lever 53 kg
   at 6 m vs 74 kg at 5 m → right down (ג). Original: generated
   numbers; torque 318 vs 370 computed by the solver.
8. **q-6117 (logical-statements)** — heights chain שירה>דנה,
   מאיה>שירה, נועה>מאיה → דנה lowest (ד). Original: generated name
   order/clues; conclusion follows from the statement alone.
9. **q-6054 (odd-word-out chapter, analogy item)** — מחבט : טניסאי
   = סטטוסקופ : ? → רופא (ג). Original: generated pair from the
   local analogy tables (tool:profession relation); distractors
   generated, key solver-derived via the relation table.
10. **q-6266 (two-groups-overlap/wordproblem)** — 29 pencils,
    27 sold → 2 left (ב). Original: generated shop/pencil numbers
    and options (3/2/1/56); arithmetic from the stem.

Verdict: no sampled item is a close structural copy — none shares
the reference pattern of identical numbers + identical option set +
identical wording. Nothing was hidden or replaced under §64.3.
