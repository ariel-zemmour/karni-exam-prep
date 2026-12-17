/**
 * §36 difficulty is measured, not assumed. The formula and the feature
 * weights live here (the owner may tune them); score bands map a raw
 * score (1–10) to the level shown to children (1, 2 or 3). The raw
 * score is never shown in the UI — only the level.
 */

export interface DifficultyWeights {
  /** Intercept of the linear formula. */
  base: number;
  /** Per extra step beyond the first (steps are counted by the solver-side features in src/lib/difficulty.ts). */
  steps: number;
  /** Per extra digit in the largest number involved. */
  digits: number;
  /** Per condition stated in the stem. */
  conditions: number;
  /** Per distractor close to the correct answer. */
  distractors: number;
  /** Per reading-length bucket (see readingBucket in scoreFromFeatures). */
  reading: number;
  /** Per extra figure rule beyond the first. */
  figureRules: number;
}

export const DIFFICULTY_WEIGHTS: DifficultyWeights = {
  base: 1,
  steps: 1.7,
  digits: 0.6,
  conditions: 0.9,
  distractors: 0.5,
  reading: 0.35,
  figureRules: 0.9,
};

export const DIFFICULTY_BANDS = {
  minScore: 1,
  maxScore: 10,
  /** Level 1 (easy): score 1..3. */
  level1Max: 3,
  /** Level 2 (medium): score 4..6. Level 3 (challenging): score 7..10. */
  level2Max: 6,
} as const;

export type DifficultyLevel = 1 | 2 | 3;

export interface DifficultyFeatures {
  /** Number of solving steps needed (from measurable stem/figure structure). */
  steps: number;
  /** Digit count of the largest number involved (stem or correct answer). */
  digits: number;
  /** Number of conditions stated in the stem. */
  conditions: number;
  /** How many distractors are close to the correct answer (0–3). */
  closeDistractors: number;
  /** Stem (plus passage, when bound) length in words. */
  readingWords: number;
  /** Extra figure rules beyond the first (0 when no figure / single rule). */
  figureRules: number;
}

export function levelForScore(score: number): DifficultyLevel {
  if (score <= DIFFICULTY_BANDS.level1Max) return 1;
  if (score <= DIFFICULTY_BANDS.level2Max) return 2;
  return 3;
}

/** A sheet's level is the band its average score falls in (§36.3). */
export function levelForAverage(average: number): DifficultyLevel {
  return levelForScore(average);
}

export function readingBucket(words: number): number {
  if (words <= 12) return 0;
  if (words <= 30) return 1;
  if (words <= 80) return 2;
  return 3;
}

/** The §36.2 formula: weighted sum of measurable features, clamped to 1–10. */
export function scoreFromFeatures(
  features: DifficultyFeatures,
  weights: DifficultyWeights = DIFFICULTY_WEIGHTS,
): number {
  const raw =
    weights.base +
    weights.steps * Math.max(0, features.steps - 1) +
    weights.digits * Math.max(0, features.digits - 1) +
    weights.conditions * features.conditions +
    weights.distractors * features.closeDistractors +
    weights.reading * readingBucket(features.readingWords) +
    weights.figureRules * features.figureRules;
  return Math.min(
    DIFFICULTY_BANDS.maxScore,
    Math.max(DIFFICULTY_BANDS.minScore, Math.round(raw)),
  );
}
