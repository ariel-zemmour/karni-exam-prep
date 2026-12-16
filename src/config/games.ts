/**
 * Game feedback timing (§20 revised): after an answer the chosen option
 * shows ✓/✗ with text for a short fixed delay, then the game advances
 * automatically. Durations live in this one place and are never shorter
 * than the 0.8s readability floor, even with the fast-feedback setting.
 */
export const GAME_FEEDBACK = {
  correctMs: 1000,
  wrongMs: 1500,
  minMs: 800,
  fastFactor: 0.6,
} as const;

export function feedbackDelayMs(correct: boolean, fast: boolean): number {
  const base = correct ? GAME_FEEDBACK.correctMs : GAME_FEEDBACK.wrongMs;
  const scaled = fast ? Math.round(base * GAME_FEEDBACK.fastFactor) : base;
  return Math.max(GAME_FEEDBACK.minMs, scaled);
}
