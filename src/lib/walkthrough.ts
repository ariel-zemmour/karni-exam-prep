import type { FigureSpec, Question } from '../types';

/**
 * Visual state rendered by the StepPlayer for one atomic walkthrough step.
 * All visuals are deterministic functions of the step — no timers, no
 * external assets, no network.
 */
export type WalkthroughVisual =
  | { kind: 'text'; lines: string[]; ltr?: boolean }
  | { kind: 'figure'; figure: FigureSpec; nextFigure?: FigureSpec }
  | { kind: 'options'; question: Question; highlightCorrect?: boolean; wrongIndex?: number }
  | {
      kind: 'cards';
      cards: { symbol: string; state: 'hidden' | 'revealed' | 'matched' }[];
      columns: number;
    }
  | { kind: 'tiles'; tiles: string[]; built?: string }
  | { kind: 'paperFold'; dx: number; dy: number; phase: 'folded' | 'unfoldH' | 'unfolded' }
  | { kind: 'netHighlight'; figure: FigureSpec; highlights: Record<number, string> }
  | { kind: 'rotationArc'; figure: FigureSpec; label: string }
  | { kind: 'bars'; bars: { label: string; segments: number; filled: number }[] };

export interface WalkthroughStep {
  stepNumber: number;
  captionHe: string;
  visualState: WalkthroughVisual;
  durationMs?: number;
}

/** Reading time for a Hebrew caption: at least 2.5s, then 65ms per character. */
export function stepDurationMs(captionHe: string): number {
  return Math.max(2500, captionHe.length * 65);
}

export function stepDuration(step: WalkthroughStep): number {
  return step.durationMs ?? stepDurationMs(step.captionHe);
}
