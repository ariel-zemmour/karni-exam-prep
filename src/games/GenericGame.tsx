import { useEffect, useRef, useState } from 'react';
import FigureView from '../components/FigureView';
import Mascot from '../components/Mascot';
import MathText from '../components/MathText';
import { OPTION_LETTERS } from '../components/QuestionCard';
import { he } from '../i18n/he';
import { feedbackDelayMs } from '../config/games';
import { formatClock } from '../lib/scoring';
import { getGameFastFeedback } from '../lib/storage';
import type { RawQuestion } from '../lib/generators';
import type { GameEndResult, ReviewEntry } from './meta';

interface GenericGameProps {
  questions: RawQuestion[];
  durationSeconds?: number;
  lives?: number;
  ladder?: boolean;
  stage?: 'ladder' | 'factory' | 'scanner' | 'bubbles' | 'bridge';
  paused: boolean;
  onEnd: (result: GameEndResult) => void;
}

interface RecordedAnswer {
  questionIndex: number;
  selectedIndex: number | null;
}

interface MarkState {
  optionIndex: number;
  correct: boolean;
}

/**
 * Multiple-choice game engine (§20 revised): tapping an answer shows
 * ✓/✗ with text on the chosen option only (the correct option is not
 * highlighted), stays for a short configured delay, then advances
 * automatically — no next button. A tap during the delay skips the wait.
 * Explanations appear only in the end-of-game review.
 */
export default function GenericGame({
  questions,
  durationSeconds,
  lives,
  ladder = false,
  stage,
  paused,
  onEnd,
}: GenericGameProps) {
  const stageKind = stage ?? (ladder ? 'ladder' : 'factory');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<RecordedAnswer[]>([]);
  const [mark, setMark] = useState<MarkState | null>(null);
  const [livesLeft, setLivesLeft] = useState<number | null>(lives ?? null);
  const [timeLeft, setTimeLeft] = useState<number | null>(durationSeconds ?? null);
  const [hidden, setHidden] = useState<number[]>([]);
  const [fiftyUsed, setFiftyUsed] = useState(false);
  const endedRef = useRef(false);
  const answersRef = useRef<RecordedAnswer[]>(answers);
  answersRef.current = answers;
  const markRef = useRef<MarkState | null>(null);

  const question = questions[index];
  const maxScore = questions.length * 15;
  const correctCount = answers.filter((a) => {
    const q = questions[a.questionIndex];
    return a.selectedIndex !== null && a.selectedIndex === q.correctIndex;
  }).length;

  const buildReview = (withPending: boolean): ReviewEntry[] => {
    const entries: ReviewEntry[] = answersRef.current.map((record) => {
      const q = questions[record.questionIndex];
      return {
        stem: q.stem,
        figure: q.figure,
        options: q.options,
        selectedIndex: record.selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect: record.selectedIndex !== null && record.selectedIndex === q.correctIndex,
        explanation: q.explanation,
      };
    });
    if (
      withPending &&
      question &&
      !answersRef.current.some((a) => a.questionIndex === index)
    ) {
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

  const finish = (withPending: boolean) => {
    if (endedRef.current) return;
    endedRef.current = true;
    const review = buildReview(withPending);
    const correct = review.filter((e) => e.isCorrect).length;
    onEnd({ score: correct * 15, maxScore, correct, total: questions.length, review });
  };

  const advanceAfterMark = () => {
    if (endedRef.current) return;
    markRef.current = null;
    setMark(null);
    if (livesLeft !== null && livesLeft <= 0) {
      finish(false);
      return;
    }
    if (index >= questions.length - 1) {
      finish(false);
      return;
    }
    setIndex((i) => i + 1);
    setHidden([]);
  };

  // Auto-advance after the configured feedback delay (pauses with the game).
  useEffect(() => {
    if (!mark || paused) return;
    const delay = feedbackDelayMs(mark.correct, getGameFastFeedback());
    const timer = window.setTimeout(() => advanceAfterMark(), delay);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mark, paused, index]);

  useEffect(() => {
    if (durationSeconds === undefined || paused) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return prev;
        if (prev <= 1) {
          window.clearInterval(timer);
          finish(markRef.current === null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [durationSeconds, paused]);

  const answer = (optionIndex: number) => {
    if (paused || endedRef.current || !question) return;
    if (mark) {
      // A tap during the feedback delay skips the wait (records nothing new).
      advanceAfterMark();
      return;
    }
    const correct = optionIndex === question.correctIndex;
    const nextAnswers = [
      ...answersRef.current.filter((a) => a.questionIndex !== index),
      { questionIndex: index, selectedIndex: optionIndex },
    ].sort((a, b) => a.questionIndex - b.questionIndex);
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    if (!correct && livesLeft !== null) {
      setLivesLeft((l) => (l === null ? l : Math.max(0, l - 1)));
    }
    const nextMark = { optionIndex, correct };
    markRef.current = nextMark;
    setMark(nextMark);
  };

  const useFifty = () => {
    if (fiftyUsed || mark || !question) return;
    const wrong = question.options
      .map((_, i) => i)
      .filter((i) => i !== question.correctIndex);
    const shuffled = [...wrong].sort(() => 0.5 - Math.random());
    setHidden(shuffled.slice(0, 2));
    setFiftyUsed(true);
  };

  if (!question) return null;

  return (
    <div>
      <div className="game-stats" aria-live="polite">
        <span className="game-stat">
          {he.games.answered}: {answers.length} / {questions.length}
        </span>
        {livesLeft !== null ? (
          <span className="game-stat" aria-label={`${he.games.lives}: ${livesLeft}`}>
            {'❤️'.repeat(Math.max(0, livesLeft)) || '—'}
          </span>
        ) : null}
        {timeLeft !== null ? (
          <span className="game-stat">⏱️ {formatClock(timeLeft)}</span>
        ) : null}
      </div>

      {ladder ? (
        <div
          className="ladder-visual"
          dir="ltr"
          aria-label={he.games.level}
          data-game-stage="ladder"
          data-rung-index={correctCount}
        >
          <div
            className="ladder-rails"
            style={{ height: `${questions.length * 36}px` }}
          >
            {questions.map((_, rung) => (
              <span
                key={rung}
                className="ladder-rung"
                style={{ bottom: `${rung * 36 + 10}px` }}
              >
                {rung + 1}
              </span>
            ))}
            <div
              className="ladder-climber"
              style={{
                bottom: `${(correctCount / Math.max(1, questions.length)) * 100}%`,
              }}
              aria-hidden="true"
            >
              <Mascot className="ladder-bear" mood="cheering" />
            </div>
          </div>
        </div>
      ) : null}

      {/* §71.1 interactive stage per mechanic (original SVG/CSS art). */}
      {stageKind === 'factory' ? (
        <div className="factory-stage" data-game-stage="series-tap" aria-hidden="true">
          <svg viewBox="0 0 320 70" className="factory-svg">
            <rect x="4" y="44" width="312" height="10" rx="5" fill="#8a93a6" />
            <circle cx="40" cy="38" r="9" fill="#5b4bdb" />
            <circle cx="120" cy="38" r="9" fill="#f5a623" />
            <circle cx="200" cy="38" r="9" fill="#7bf1a8" />
            <circle cx="280" cy="38" r="9" fill="#ff8fab" />
            <rect x="24" y="12" width="18" height="18" rx="3" fill="#5b4bdb" />
            <circle cx="128" cy="20" r="10" fill="#f5a623" />
            <path d="M196 10 L212 28 L180 28 Z" fill="#7bf1a8" />
            <rect x="268" y="12" width="22" height="22" rx="4" fill="#ff8fab" transform="rotate(20 279 23)" />
          </svg>
          <div className="factory-belt" />
        </div>
      ) : null}
      {stageKind === 'scanner' ? (
        <div className="scanner-stage" data-game-stage="timed-shape-match" aria-hidden="true">
          <svg viewBox="0 0 240 90" className="scanner-svg">
            <ellipse cx="120" cy="74" rx="86" ry="10" fill="#c9c2dd" />
            <g className="scanner-spin">
              <rect x="104" y="18" width="32" height="32" rx="6" fill="#5b4bdb" />
              <circle cx="120" cy="34" r="9" fill="#ffd166" />
            </g>
            <path d="M30 20 L210 20" stroke="#5b4bdb" strokeWidth="3" strokeDasharray="6 6" />
            <path d="M30 20 l10 -6 M30 20 l10 6" stroke="#5b4bdb" strokeWidth="3" fill="none" />
            <path d="M210 20 l-10 -6 M210 20 l-10 6" stroke="#5b4bdb" strokeWidth="3" fill="none" />
          </svg>
        </div>
      ) : null}
      {stageKind === 'bubbles' ? (
        <div className="bubbles-stage" data-game-stage="odd-one-out" aria-hidden="true">
          <span className="bubble bubble-a">●</span>
          <span className="bubble bubble-b">▲</span>
          <span className="bubble bubble-c">■</span>
          <span className="bubble bubble-d">◆</span>
        </div>
      ) : null}
      {stageKind === 'bridge' ? (
        <div className="bridge-stage" data-game-stage="analogy-fill" aria-hidden="true">
          <svg viewBox="0 0 320 60" className="bridge-svg">
            <path d="M10 50 Q160 6 310 50" fill="none" stroke="#8a6d3b" strokeWidth="7" strokeLinecap="round" />
            <rect x="118" y="18" width="84" height="20" rx="6" fill="#ffffff" stroke="#5b4bdb" strokeWidth="3" strokeDasharray="6 4" />
            <circle cx="60" cy="34" r="12" fill="#5b4bdb" />
            <circle cx="260" cy="34" r="12" fill="#f5a623" />
          </svg>
        </div>
      ) : null}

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
              hidden.includes(optionIndex) ? 'is-hidden' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <button
                key={optionIndex}
                type="button"
                className={classes}
                disabled={paused || hidden.includes(optionIndex)}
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

        {ladder ? (
          <div className="chip-row" style={{ marginTop: 14 }}>
            <button type="button" className="chip-button" disabled={fiftyUsed || mark !== null} onClick={useFifty}>
              50:50
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
