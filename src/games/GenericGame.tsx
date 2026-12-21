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
  paused,
  onEnd,
}: GenericGameProps) {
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
        <div className="ladder-visual" dir="ltr" aria-label={he.games.level}>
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
