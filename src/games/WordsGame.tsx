import { useEffect, useMemo, useRef, useState } from 'react';
import { he } from '../i18n/he';
import { feedbackDelayMs } from '../config/games';
import { finalizeFromTiles, wordsEqual } from '../lib/finalLetters';
import { formatClock } from '../lib/scoring';
import { getGameFastFeedback } from '../lib/storage';
import type { Difficulty } from '../types';
import { buildWordPuzzles } from './questions';
import type { GameEndResult, ReviewEntry } from './meta';

interface WordsGameProps {
  difficulty: Difficulty;
  seed: number;
  paused: boolean;
  onEnd: (result: GameEndResult) => void;
}

interface RecordedPuzzle {
  puzzleIndex: number;
  builtWord: string;
}

/**
 * Word builder (§20 revised): completing the word submits it, shows
 * ✓/✗ with text for the configured delay, then moves on automatically
 * (a tap during the delay skips the wait). Wrong words cost one life.
 * Explanations appear only in the end-of-game review.
 */
export default function WordsGame({ difficulty, seed, paused, onEnd }: WordsGameProps) {
  const puzzles = useMemo(() => buildWordPuzzles(difficulty, seed), [difficulty, seed]);
  const maxScore = puzzles.length * 15;

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [records, setRecords] = useState<RecordedPuzzle[]>([]);
  const [mark, setMark] = useState<boolean | null>(null);
  const [livesLeft, setLivesLeft] = useState(3);
  const [timeLeft, setTimeLeft] = useState(120);
  const endedRef = useRef(false);
  const recordsRef = useRef<RecordedPuzzle[]>([]);
  const submittedRef = useRef(-1);
  const markRef = useRef<boolean | null>(null);
  const livesRef = useRef(3);

  const puzzle = puzzles[index];

  const explanationFor = (puzzleIndex: number): string => {
    const p = puzzles[puzzleIndex];
    return p.relation === 'synonym'
      ? `המילה ${p.word} היא נרדפת ל־${p.sourceWord}.`
      : `המילה ${p.word} היא ההפך מ־${p.sourceWord}.`;
  };

  const buildReview = (withPending: boolean): ReviewEntry[] => {
    const entries: ReviewEntry[] = recordsRef.current.map((record) => {
      const p = puzzles[record.puzzleIndex];
      return {
        stem: p.hint,
        childText: record.builtWord,
        correctText: p.word,
        isCorrect: wordsEqual(record.builtWord, p.word),
        explanation: explanationFor(record.puzzleIndex),
      };
    });
    if (
      withPending &&
      puzzle &&
      !recordsRef.current.some((r) => r.puzzleIndex === index)
    ) {
      entries.push({
        stem: puzzle.hint,
        childText: he.games.unanswered,
        correctText: puzzle.word,
        isCorrect: false,
        explanation: explanationFor(index),
      });
    }
    return entries;
  };

  const finish = (withPending: boolean) => {
    if (endedRef.current) return;
    endedRef.current = true;
    const review = buildReview(withPending);
    const correct = review.filter((e) => e.isCorrect).length;
    onEnd({ score: correct * 15, maxScore, correct, total: puzzles.length, review });
  };

  const advanceAfterMark = () => {
    if (endedRef.current) return;
    markRef.current = null;
    setMark(null);
    if (livesRef.current <= 0) {
      finish(false);
      return;
    }
    if (index >= puzzles.length - 1) {
      finish(false);
      return;
    }
    setIndex((i) => i + 1);
    setSelected([]);
  };

  // Auto-advance after the feedback delay (pauses with the game).
  useEffect(() => {
    if (mark === null || paused) return;
    const timer = window.setTimeout(
      () => advanceAfterMark(),
      feedbackDelayMs(mark, getGameFastFeedback()),
    );
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mark, paused, index]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (timeLeft === 0) finish(markRef.current === null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft]);

  const built = puzzle
    ? finalizeFromTiles(
        selected.map((id) => puzzle.tiles.find((t) => t.id === id)?.letter ?? ''),
      )
    : '';

  // Submit the moment the word is complete; the mark shows, then we move on.
  useEffect(() => {
    if (paused || !puzzle || endedRef.current) return;
    if (submittedRef.current === index) return;
    if (selected.length !== Array.from(puzzle.word).length) return;
    submittedRef.current = index;
    const correct = wordsEqual(built, puzzle.word);
    recordsRef.current = [
      ...recordsRef.current,
      { puzzleIndex: index, builtWord: built },
    ];
    setRecords(recordsRef.current);
    if (!correct) {
      livesRef.current = Math.max(0, livesRef.current - 1);
      setLivesLeft(livesRef.current);
    }
    markRef.current = correct;
    setMark(correct);
  }, [selected, index, paused, puzzle, built]);

  if (!puzzle) return null;

  const pickTile = (id: number) => {
    if (paused) return;
    if (mark !== null) {
      // Tap during the feedback delay: move on immediately.
      advanceAfterMark();
      return;
    }
    if (selected.includes(id)) return;
    setSelected((prev) => [...prev, id]);
  };

  const clearBuilt = () => {
    if (mark !== null) {
      advanceAfterMark();
      return;
    }
    setSelected([]);
  };

  return (
    <div>
      <div className="game-stats" aria-live="polite">
        <span className="game-stat">
          {he.games.answered}: {records.length} / {puzzles.length}
        </span>
        <span className="game-stat" aria-label={`${he.games.lives}: ${livesLeft}`}>
          {'❤️'.repeat(Math.max(0, livesLeft)) || '—'}
        </span>
        <span className="game-stat">⏱️ {formatClock(timeLeft)}</span>
      </div>

      <div className="card word-stage" style={{ marginTop: 14, textAlign: 'center' }} data-game-stage="word-builder">
        <p>
          <span className="chip">💡 {puzzle.hint}</span>
        </p>
        <p className="word-built" aria-label={`${he.games.typeWord}: ${built}`}>
          {built || '□'.repeat(Array.from(puzzle.word).length)}
        </p>
        {mark !== null ? (
          <p className="answer-feedback" role="status">
            {mark ? `✓ ${he.games.rightNow}` : `✗ ${he.games.wrongMark}`}
          </p>
        ) : null}

        <div className="word-tiles">
          {puzzle.tiles.map((tile) => (
            <button
              key={tile.id}
              type="button"
              className={selected.includes(tile.id) ? 'word-tile used' : 'word-tile'}
              disabled={paused || selected.includes(tile.id)}
              aria-label={tile.letter}
              onClick={() => pickTile(tile.id)}
            >
              {tile.letter}
            </button>
          ))}
        </div>

        <div className="chip-row" style={{ justifyContent: 'center' }}>
          <button type="button" className="button" disabled={paused} onClick={clearBuilt}>
            🧹 {he.games.clear}
          </button>
        </div>
      </div>
    </div>
  );
}
