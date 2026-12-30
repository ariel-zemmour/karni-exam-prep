import { useEffect, useRef, useState } from 'react';
import FigureView from '../components/FigureView';
import Mascot from '../components/Mascot';
import MathText from '../components/MathText';
import { OPTION_LETTERS } from '../components/QuestionCard';
import { he } from '../i18n/he';
import { feedbackDelayMs } from '../config/games';
import { getGameFastFeedback } from '../lib/storage';
import type { RawQuestion } from '../lib/generators';
import type { Difficulty } from '../types';
import type { GameEndResult, ReviewEntry } from './meta';

interface RaceGameProps {
  questions: RawQuestion[];
  difficulty: Difficulty;
  paused: boolean;
  onEnd: (result: GameEndResult) => void;
}

/** Seconds the computer runner needs for the whole track, by difficulty. */
export const RACE_COMPUTER_TIME_SECONDS: Record<number, number> = {
  1: 95,
  2: 65,
  3: 45,
};

/**
 * A real race (§19.4 + §20 revised): the child's runner moves forward
 * only on a correct answer, together with the ✓/✗ mark; the computer
 * runner advances on its own difficulty-based clock. After the short
 * feedback delay the game moves to the next question automatically
 * (a tap during the delay skips the wait). Explanations appear only in
 * the end-of-game review, and the correct option is never highlighted
 * during play.
 */
export default function RaceGame({
  questions,
  difficulty,
  paused,
  onEnd,
}: RaceGameProps) {
  const totalSteps = Math.max(1, questions.length);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [mark, setMark] = useState<{ optionIndex: number; correct: boolean } | null>(null);
  const [computerPos, setComputerPos] = useState(0); // in steps, 0..totalSteps
  const endedRef = useRef(false);
  const answersRef = useRef<(number | null)[]>([]);
  const computerPosRef = useRef(0);
  const markRef = useRef<typeof mark>(null);

  const question = questions[index];
  const maxScore = questions.length * 15;
  const correctCount = answers.filter(
    (selected, i) => selected !== null && selected === questions[i].correctIndex,
  ).length;

  const buildReview = (withPending: boolean): ReviewEntry[] => {
    const entries: ReviewEntry[] = answersRef.current.map((selectedIndex, i) => {
      const q = questions[i];
      return {
        stem: q.stem,
        figure: q.figure,
        options: q.options,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect: selectedIndex !== null && selectedIndex === q.correctIndex,
        explanation: q.explanation,
      };
    });
    if (withPending && question && answersRef.current.length === index) {
      entries.push({
        stem: question.stem,
        figure: question.figure,
        options: question.options,
        selectedIndex: null,
        correctIndex: question.correctIndex,
        isCorrect: false,
        explanation: question.explanation,
      });
    }
    return entries;
  };

  const finish = (winner: 'child' | 'computer', withPending: boolean) => {
    if (endedRef.current) return;
    endedRef.current = true;
    const review = buildReview(withPending);
    const correct = review.filter((e) => e.isCorrect).length;
    onEnd({ score: correct * 15, maxScore, correct, total: questions.length, winner, review });
  };

  const advanceAfterMark = () => {
    if (endedRef.current) return;
    markRef.current = null;
    setMark(null);
    const correctNow = answersRef.current.filter(
      (selected, i) => selected !== null && selected === questions[i].correctIndex,
    ).length;
    if (correctNow >= totalSteps) {
      finish('child', false);
      return;
    }
    if (index >= questions.length - 1) {
      finish(correctNow >= computerPosRef.current ? 'child' : 'computer', false);
      return;
    }
    setIndex((i) => i + 1);
  };

  // Auto-advance after the configured feedback delay (pauses with the game).
  useEffect(() => {
    if (!mark || paused) return;
    const delay = feedbackDelayMs(mark.correct, getGameFastFeedback());
    const timer = window.setTimeout(() => advanceAfterMark(), delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mark, paused, index]);

  // Computer runner clock (difficulty-based speed; stops when paused/finished).
  useEffect(() => {
    if (paused || endedRef.current) return;
    const durationMs = (RACE_COMPUTER_TIME_SECONDS[difficulty] ?? 65) * 1000;
    let raf = 0;
    let lastTs: number | null = null;
    const loop = (ts: number) => {
      if (lastTs === null) {
        lastTs = ts;
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const delta = ts - lastTs;
      lastTs = ts;
      setComputerPos((prev) => {
        const next = prev + (delta / durationMs) * totalSteps;
        computerPosRef.current = Math.min(totalSteps, next);
        if (next >= totalSteps && !endedRef.current) {
          window.requestAnimationFrame(() => finish('computer', markRef.current === null));
          return totalSteps;
        }
        return Math.min(totalSteps, next);
      });
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, difficulty, totalSteps]);

  const answer = (optionIndex: number) => {
    if (paused || endedRef.current || !question) return;
    if (mark) {
      // Tap during the feedback delay: advance immediately.
      advanceAfterMark();
      return;
    }
    const correct = optionIndex === question.correctIndex;
    const nextAnswers = [...answersRef.current, optionIndex];
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    const nextMark = { optionIndex, correct };
    markRef.current = nextMark;
    setMark(nextMark);
  };

  if (!question) return null;

  const childPercent = Math.min(100, (correctCount / totalSteps) * 100);
  const computerPercent = Math.min(100, (computerPos / totalSteps) * 100);

  return (
    <div>
      <div className="game-stats" aria-live="polite">
        <span className="game-stat">
          {he.games.answered}: {answers.length} / {questions.length}
        </span>
      </div>

      <div
        className="race-track"
        dir="ltr"
        role="img"
        aria-label={he.games.race.track}
        data-game-stage="race"
        data-progress-percent={childPercent}
      >
        {/* §71.1 scenery: sun, clouds, start flag, dust particles. */}
        <svg className="race-scenery" viewBox="0 0 800 90" aria-hidden="true" preserveAspectRatio="none">
          <circle cx="70" cy="26" r="16" fill="#ffd166" />
          <ellipse cx="180" cy="24" rx="34" ry="10" fill="#ffffff" opacity="0.85" />
          <ellipse cx="320" cy="18" rx="26" ry="8" fill="#ffffff" opacity="0.7" />
          <ellipse cx="560" cy="22" rx="38" ry="10" fill="#ffffff" opacity="0.8" />
          <path d="M8 78 L40 46 L72 78 Z" fill="#b8e6c9" />
          <path d="M660 78 L694 44 L728 78 Z" fill="#b8e6c9" />
        </svg>
        <span className="race-flag race-flag-start" aria-hidden="true">🚦</span>
        <div className="race-lane">
          <span className="race-lane-label">{he.games.race.childRunner}</span>
          <div
            className="runner runner-child"
            style={{ left: `calc(${childPercent}% - 18px)` }}
          >
            <Mascot className="runner-mascot" mood="cheering" />
          </div>
          <div className="race-progress" style={{ width: `${childPercent}%` }} />
        </div>
        <div className="race-lane">
          <span className="race-lane-label">{he.games.race.computerRunner}</span>
          <div
            className="runner runner-computer"
            style={{ left: `calc(${computerPercent}% - 18px)` }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 48 48" className="runner-robot">
              <rect x="10" y="12" width="28" height="22" rx="6" fill="#8a93a6" stroke="#241d4f" strokeWidth="3" />
              <circle cx="18" cy="23" r="3" fill="#241d4f" />
              <circle cx="30" cy="23" r="3" fill="#241d4f" />
              <line x1="18" y1="30" x2="30" y2="30" stroke="#241d4f" strokeWidth="3" strokeLinecap="round" />
              <line x1="24" y1="12" x2="24" y2="5" stroke="#241d4f" strokeWidth="3" strokeLinecap="round" />
              <circle cx="24" cy="4" r="3" fill="#f5a623" />
              <rect x="14" y="36" width="5" height="8" rx="2" fill="#241d4f" transform="rotate(18 16 40)" />
              <rect x="29" y="36" width="5" height="8" rx="2" fill="#241d4f" transform="rotate(-18 31 40)" />
            </svg>
          </div>
          <div className="race-progress computer" style={{ width: `${computerPercent}%` }} />
        </div>
        <div className="finish-line" aria-label={he.games.race.finishLine}>
          <span>🏁</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <p className="question-stem">
          <MathText text={question.stem} />
        </p>
        {question.figure ? (
          <div className="question-figure">
            <FigureView figure={question.figure} />
          </div>
        ) : null}

        <div className="game-options">
          {question.options.map((option, optionIndex) => {
            const isMarked = mark?.optionIndex === optionIndex;
            const classes = [
              'button game-option',
              isMarked && mark?.correct ? 'is-correct' : '',
              isMarked && !mark?.correct ? 'is-wrong' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={optionIndex}
                type="button"
                className={classes}
                disabled={paused}
                onClick={() => answer(optionIndex)}
              >
                <strong>{OPTION_LETTERS[optionIndex]}.</strong>{' '}
                {option.figure ? (
                  <FigureView figure={option.figure} label={`אפשרות ${OPTION_LETTERS[optionIndex]}`} className="option-figure" />
                ) : (
                  <span>
                    <MathText text={option.text ?? ''} />
                  </span>
                )}
                {isMarked ? (
                  <span className="answer-mark" role="status">
                    {mark?.correct ? `✓ ${he.games.rightNow}` : `✗ ${he.games.wrongMark}`}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
