import { useEffect, useMemo, useRef, useState } from 'react';
import FigureView from '../components/FigureView';
import { he } from '../i18n/he';
import { feedbackDelayMs } from '../config/games';
import { formatClock } from '../lib/scoring';
import { getGameFastFeedback } from '../lib/storage';
import type { Difficulty } from '../types';
import { buildMemoryDeck, memoryPairCount } from './questions';
import type { GameEndResult, ReviewEntry } from './meta';

const SHAPE_LABELS: Record<string, string> = {
  circle: 'עיגול',
  square: 'ריבוע',
  triangle: 'משולש',
  star: 'כוכב',
  diamond: 'מעוין',
  pentagon: 'מחומש',
  hexagon: 'משושה',
};

interface MemoryGameProps {
  difficulty: Difficulty;
  seed: number;
  paused: boolean;
  onEnd: (result: GameEndResult) => void;
}

interface Attempt {
  firstIndex: number;
  secondIndex: number;
  matched: boolean;
}

/**
 * Matching pairs (§20 revised): completing a pair shows ✓/✗ with text
 * during the reveal, then both cards turn back automatically after the
 * configured delay (a tap during the delay resolves immediately).
 * Explanations appear only in the end-of-game review.
 */
export default function MemoryGame({ difficulty, seed, paused, onEnd }: MemoryGameProps) {
  const pairCount = memoryPairCount(difficulty);
  const { cards: deck, columns } = useMemo(
    () => buildMemoryDeck(difficulty, seed),
    [difficulty, seed],
  );

  const [flipped, setFlipped] = useState<number[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [mark, setMark] = useState<boolean | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const endedRef = useRef(false);
  const lockRef = useRef(false);
  const resolvedRef = useRef(true);
  const attemptsRef = useRef<Attempt[]>([]);
  const foundRef = useRef<Set<number>>(new Set());

  useEffect(() => {
    if (paused || endedRef.current) return;
    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const resolvePair = () => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    setFlipped([]);
    setMark(null);
    lockRef.current = false;
    if (foundRef.current.size >= pairCount && !endedRef.current) {
      endedRef.current = true;
      const review: ReviewEntry[] = attemptsRef.current.map((a) => {
        const firstFigure = deck[a.firstIndex].figure;
        const secondFigure = deck[a.secondIndex].figure;
        return {
          stem: 'קלפים שהפכנו',
          childFigure: secondFigure,
          correctFigure: firstFigure,
          childText: SHAPE_LABELS[firstFigure.cells[0]?.shapes[0]?.kind ?? ''],
          correctText: SHAPE_LABELS[firstFigure.cells[0]?.shapes[0]?.kind ?? ''],
          isCorrect: a.matched,
          explanation: a.matched
            ? 'שני הקלפים זהים — מצאנו זוג.'
            : 'הקלפים אינם זהים. מחפשים את הקלף הזהה לקלף הראשון.',
        };
      });
      const moves = attemptsRef.current.length;
      const maxScore = pairCount * 20;
      const score = Math.max(
        pairCount * 5,
        maxScore - Math.max(0, moves - pairCount) * 2,
      );
      onEnd({ score, maxScore, correct: pairCount, total: pairCount, review });
    }
  };
  const resolvePairRef = useRef(resolvePair);
  resolvePairRef.current = resolvePair;

  useEffect(() => {
    if (flipped.length !== 2) return;
    const [first, second] = flipped;
    const firstCard = deck[first];
    const secondCard = deck[second];
    const matched = firstCard.pairId === secondCard.pairId;
    const attempt: Attempt = { firstIndex: first, secondIndex: second, matched };
    attemptsRef.current = [...attemptsRef.current, attempt];
    setAttempts(attemptsRef.current);
    if (matched) foundRef.current.add(firstCard.pairId);
    resolvedRef.current = false;
    setMark(matched);

    const deadline = performance.now() + feedbackDelayMs(matched, getGameFastFeedback());
    let raf = 0;
    const tick = (now: number) => {
      if (now >= deadline) {
        resolvePairRef.current();
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flipped]);

  const flip = (index: number) => {
    if (paused || endedRef.current) return;
    if (lockRef.current) {
      // Tap during the feedback reveal: resolve the pair immediately.
      resolvePairRef.current();
      return;
    }
    if (flipped.length >= 2 || flipped.includes(index)) return;
    const nextFlipped = [...flipped, index];
    if (nextFlipped.length === 2) lockRef.current = true;
    setFlipped(nextFlipped);
  };

  return (
    <div>
      <div className="game-stats">
        <span className="game-stat">
          {he.games.moves}: {attempts.length}
        </span>
        <span className="game-stat">⏱️ {formatClock(elapsed)}</span>
      </div>

      {mark !== null ? (
        <p className="answer-feedback" role="status">
          {mark ? `✓ ${he.games.rightNow}` : `✗ ${he.games.wrongMark}`}
        </p>
      ) : null}

      <div
        className="memory-board"
        data-game-stage="memory"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(72px, 96px))` }}
      >
        {deck.map((card, index) => {
          const revealed = flipped.includes(index);
          return (
            <button
              key={card.key}
              type="button"
              className={revealed ? 'memory-card revealed' : 'memory-card'}
              aria-label={
                revealed
                  ? (SHAPE_LABELS[card.figure.cells[0]?.shapes[0]?.kind ?? ''] ?? 'צורה')
                  : 'כרטיס הפוך'
              }
              aria-pressed={revealed}
              disabled={paused}
              onClick={() => flip(index)}
            >
              {revealed ? (
                <FigureView figure={card.figure} className="option-figure" />
              ) : (
                '?'
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
