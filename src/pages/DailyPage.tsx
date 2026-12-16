import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Confetti from '../components/Confetti';
import Modal from '../components/Modal';
import QuestionCard from '../components/QuestionCard';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import {
  generateArithmetic,
  generateFigureQuestion,
  generateSeries,
  generateVerbal,
  generateWordProblem,
} from '../lib/generators';
import { generateSentence } from '../lib/textGenerators';
import type { RawQuestion } from '../lib/generators';
import { makeRng } from '../lib/rng';
import { computeDomainBreakdown } from '../lib/domains';
import { countCorrect, formatClock, percent, scoreBand } from '../lib/scoring';
import { getQuizProgress, recordQuizResult, saveQuizProgress } from '../lib/storage';
import type { Difficulty, Question } from '../types';

const DAY_COUNT = 18;
const DAY_SECONDS = 12 * 60;

function defaultDay(): number {
  const start = new Date(2026, 11, 2);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  start.setHours(0, 0, 0, 0);
  const diff = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  return Math.min(DAY_COUNT, Math.max(1, diff));
}

function difficultyFor(day: number, index: number): Difficulty {
  if (day <= 5) return index % 3 === 2 ? 2 : 1;
  if (day <= 11) return index % 4 === 3 ? 3 : 2;
  return index % 3 === 0 ? 2 : 3;
}

function buildDayQuestions(day: number): Question[] {
  const rng = makeRng(`daily-${day}-2026`);
  const makers: ((difficulty: Difficulty) => RawQuestion)[] = [
    (d) => generateArithmetic(rng, d),
    (d) => generateSeries(rng, d),
    (d) => generateWordProblem(rng, d),
    (d) => generateArithmetic(rng, d),
    (d) => generateVerbal(rng, d),
    (d) => generateSentence(rng, d),
    (d) => generateVerbal(rng, d),
    (d) => generateSentence(rng, d),
    (d) => generateFigureQuestion(rng, d),
    (d) => generateFigureQuestion(rng, d),
  ];
  return makers.map((make, index) => {
    const raw = make(difficultyFor(day, index));
    return {
      id: `daily-${day}-q${index + 1}`,
      topicId: raw.topicId,
      track: 'stage-b',
      difficulty: raw.difficulty,
      stem: raw.stem,
      passageId: raw.passageId,
      figure: raw.figure,
      options: raw.options,
      correctIndex: raw.correctIndex,
      explanation: raw.explanation,
    } satisfies Question;
  });
}

function DailyRunner({ day }: { day: number }) {
  const questions = useMemo(() => buildDayQuestions(day), [day]);
  const storageKey = `daily-${day}`;
  const [answers, setAnswers] = useState<Record<string, number>>(() => ({
    ...getQuizProgress(storageKey).answers,
  }));
  const [checked, setChecked] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeUpOpen, setTimeUpOpen] = useState(false);
  const [withClock, setWithClock] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(DAY_SECONDS);
  const recordedRef = useRef(false);

  const answered = questions.filter((q) => answers[q.id] !== undefined).length;
  const correct = countCorrect(answers, questions);
  const pct = percent(correct, questions.length);

  useEffect(() => {
    if (!withClock || checked || timeUpOpen) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setTimeUpOpen(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [withClock, checked, timeUpOpen]);

  const doCheck = () => {
    setChecked(true);
    setConfirmOpen(false);
    setTimeUpOpen(false);
    saveQuizProgress(storageKey, { answers, flagged: [], checked: true });
    if (!recordedRef.current) {
      recordedRef.current = true;
      recordQuizResult(storageKey, pct);
    }
  };

  const tryAgain = () => {
    setAnswers({});
    setChecked(false);
    setSecondsLeft(DAY_SECONDS);
    recordedRef.current = false;
    saveQuizProgress(storageKey, { answers: {}, flagged: [], checked: false });
  };

  const headings = [he.daily.quantHeading, he.daily.verbalHeading, he.daily.figuralHeading];
  const groupStart = [0, 4, 8];

  return (
    <div>
      <div className="quiz-sticky-bar" aria-live="polite">
        <span>{format(he.quiz.answeredOf, { answered, total: questions.length })}</span>
        <div className="progress-track" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ width: `${Math.round((answered / questions.length) * 100)}%` }}
          />
        </div>
        {withClock && !checked ? (
          <span>⏱️ {formatClock(secondsLeft)}</span>
        ) : null}
      </div>

      <p>
        <label>
          <input
            type="checkbox"
            checked={withClock}
            disabled={checked}
            onChange={(e) => setWithClock(e.target.checked)}
          />{' '}
          ⏱️ {he.daily.withClock}
        </label>{' '}
        · 🧮 {he.daily.noCalculator}
      </p>

      {checked ? (
        <section className="card results-card" aria-live="polite">
          <Confetti active={pct >= 70} />
          <h2>{he.quiz.results}</h2>
          <div className="results-percent">{format(he.quiz.percent, { n: pct })}</div>
          <p>{format(he.quiz.correctOf, { correct, total: questions.length })}</p>
          <p>
            <strong>{he.quiz.scoreBand[scoreBand(pct)]}</strong>
          </p>
          {(() => {
            const b = computeDomainBreakdown(questions, answers);
            return (
              <p>
                <strong>
                  {format(he.domains.breakdown, {
                    qCorrect: b.quantitative.correct,
                    qTotal: b.quantitative.total,
                    vCorrect: b.verbal.correct,
                    vTotal: b.verbal.total,
                    fCorrect: b.figural.correct,
                    fTotal: b.figural.total,
                  })}
                </strong>
              </p>
            );
          })()}
          <p>{he.quiz.lockedNotice}</p>
          <div className="results-actions">
            <button type="button" className="button primary" onClick={tryAgain}>
              ↻ {he.common.tryAgain}
            </button>
            <Link className="button" to="/exams">
              📝 {he.nav.exams}
            </Link>
          </div>
        </section>
      ) : null}

      {groupStart.map((start, groupIndex) => (
        <section key={groupIndex}>
          <h2 className="section-title">{headings[groupIndex]}</h2>
          {questions.slice(start, start + (groupIndex === 2 ? 2 : 4)).map((question, i) => (
            <QuestionCard
              key={question.id}
              question={question}
              number={start + i + 1}
              selected={answers[question.id]}
              onSelect={(optionIndex) =>
                setAnswers((prev) => ({ ...prev, [question.id]: optionIndex }))
              }
              locked={checked}
            />
          ))}
        </section>
      ))}

      {!checked ? (
        <button
          type="button"
          className="button primary"
          onClick={() =>
            answered < questions.length ? setConfirmOpen(true) : doCheck()
          }
        >
          ✓ {he.quiz.checkAnswers}
        </button>
      ) : null}

      <Modal
        open={confirmOpen}
        title={he.quiz.unansweredTitle}
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <button type="button" className="button primary" onClick={() => setConfirmOpen(false)}>
              {he.quiz.backToComplete}
            </button>
            <button type="button" className="button" onClick={doCheck}>
              {he.quiz.checkAnyway}
            </button>
          </>
        }
      >
        <p>{format(he.quiz.unansweredBody, { n: questions.length - answered })}</p>
      </Modal>

      <Modal
        open={timeUpOpen}
        title={he.quiz.timeUpTitle}
        onClose={() => {
          setTimeUpOpen(false);
          setWithClock(false);
        }}
        footer={
          <>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                setTimeUpOpen(false);
                setWithClock(false);
              }}
            >
              {he.quiz.continuePractice}
            </button>
            <button type="button" className="button" onClick={doCheck}>
              {he.quiz.checkNow}
            </button>
          </>
        }
      >
        <p>{he.quiz.timeUpBody}</p>
      </Modal>
    </div>
  );
}

export default function DailyPage() {
  useStoreVersion();
  const [searchParams, setSearchParams] = useSearchParams();
  const dayParam = Number(searchParams.get('day'));
  const day =
    Number.isFinite(dayParam) && dayParam >= 1 && dayParam <= DAY_COUNT
      ? Math.floor(dayParam)
      : defaultDay();

  const best = getQuizProgress(`daily-${day}`).best;

  return (
    <div>
      <h1 className="page-title">
        📅 {he.daily.title} — {he.daily.dayLabel} {day}
      </h1>
      <p className="page-subtitle">{he.daily.subtitle}</p>

      <div className="filters">
        <label>
          {he.daily.chooseDay}
          <select
            value={day}
            onChange={(e) => setSearchParams({ day: e.target.value })}
            aria-label={he.daily.chooseDay}
          >
            {Array.from({ length: DAY_COUNT }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {he.daily.dayLabel} {n}
              </option>
            ))}
          </select>
        </label>
        {best !== null ? (
          <span className="chip">
            🏆 {he.daily.bestDay}: {best}%
          </span>
        ) : null}
      </div>

      <DailyRunner key={day} day={day} />
    </div>
  );
}
