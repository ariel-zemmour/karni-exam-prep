/** Pure scoring helpers, unit-tested independently of React. */

export type ScoreBand = 'high' | 'good' | 'ok' | 'low';

/** Percentage with standard rounding. Never NaN for an empty quiz. */
export function percent(correct: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 0;
  return Math.round((correct / total) * 100);
}

export function scoreBand(percentValue: number): ScoreBand {
  if (percentValue >= 90) return 'high';
  if (percentValue >= 70) return 'good';
  if (percentValue >= 50) return 'ok';
  return 'low';
}

/** Count answers that match the correct index. */
export function countCorrect(
  answers: Record<string, number>,
  questions: { id: string; correctIndex: number }[],
): number {
  let correct = 0;
  for (const question of questions) {
    if (answers[question.id] === question.correctIndex) correct += 1;
  }
  return correct;
}

/** 1-3 stars from a ratio (0..1). */
export function starsForRatio(ratio: number): number {
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.6) return 2;
  if (ratio > 0) return 1;
  return 0;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
