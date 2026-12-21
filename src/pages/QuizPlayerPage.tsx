import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Confetti from '../components/Confetti';
import Modal from '../components/Modal';
import QuestionCard, { OPTION_LETTERS } from '../components/QuestionCard';
import { topicName, trackName } from '../config/exam';
import type { TopicId } from '../config/exam';
import { getGroups, getQuiz, getQuizQuestions } from '../data/content';
import { format, he } from '../i18n/he';
import { computeDomainBreakdown } from '../lib/domains';
import { buildPassageNarrationText } from '../lib/explanation';
import NarrateButton from '../components/NarrateButton';
import { countCorrect, formatClock, percent, scoreBand } from '../lib/scoring';
import Mascot from '../components/Mascot';
import ScratchPad from '../components/ScratchPad';
import type { ScratchState } from '../components/ScratchPad';
import { hebrewNarrator } from '../utils/hebrewNarrator';
import {
  getQuizProgress,
  recordQuizResult,
  saveQuizProgress,
  setResume,
} from '../lib/storage';
import type { Question } from '../types';
import NotFoundPage from './NotFoundPage';

const PAGE_SIZE = 10;

interface VisibleItem {
  question: Question;
  number: number;
  passage?: { title: string; text: string };
}

export default function QuizPlayerPage() {
  const { id } = useParams();
  const location = useLocation();
  const quiz = id ? getQuiz(id) : undefined;

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  // §35: the wrong-only run is removed for review sheets (exams keep it).
  const onlyMistakes = quiz?.kind === 'exam' && searchParams.get('only') === '1';
  const withClock = searchParams.get('clock') === '1';

  const playerKey = quiz ? (onlyMistakes ? `practice-${quiz.id}` : quiz.id) : 'unknown';

  const allQuestions = useMemo<Question[]>(() => {
    if (!quiz) return [];
    const full = getQuizQuestions(quiz);
    if (!onlyMistakes) return full;
    const saved = getQuizProgress(quiz.id);
    return full.filter((q) => saved.answers[q.id] !== q.correctIndex);
  }, [quiz, onlyMistakes]);

  const isExam = quiz?.kind === 'exam' && !onlyMistakes;

  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    if (!quiz) return {};
    return { ...getQuizProgress(playerKey).answers };
  });
  const [flagged, setFlagged] = useState<string[]>(() => {
    if (!quiz) return [];
    return [...getQuizProgress(playerKey).flagged];
  });
  const [hadSavedAnswers] = useState<boolean>(() => {
    if (!quiz) return false;
    return Object.keys(getQuizProgress(playerKey).answers).length > 0;
  });
  // §35.3: a checked review sheet reopens locked (review only, never
  // answerable again). Exams keep their current behavior.
  const [checked, setChecked] = useState<boolean>(() => {
    if (!quiz || onlyMistakes) return false;
    return quiz.kind === 'review' && getQuizProgress(playerKey).checked;
  });
  const [page, setPage] = useState(0);
  const [unansweredOpen, setUnansweredOpen] = useState(false);
  const [timeUpOpen, setTimeUpOpen] = useState(false);
  const [clockOn, setClockOn] = useState(withClock && quiz?.kind === 'exam' && !onlyMistakes);
  const [secondsLeft, setSecondsLeft] = useState(() => (quiz?.timeLimitMinutes ?? 70) * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const startedAtRef = useRef<number>(Date.now());
  // §46 exam pause (timed exams only). Persisted so a reload while
  // paused keeps the exam paused with the clock frozen.
  const initialProgress = quiz && !onlyMistakes ? getQuizProgress(playerKey) : null;
  const [paused, setPaused] = useState<boolean>(
    () => quiz?.kind === 'exam' && !onlyMistakes && initialProgress?.paused === true,
  );
  const [pausedSecondsLeft, setPausedSecondsLeft] = useState<number | null>(
    () => initialProgress?.pausedSecondsLeft ?? null,
  );
  const [totalPausedSeconds, setTotalPausedSeconds] = useState<number>(
    () => initialProgress?.totalPausedSeconds ?? 0,
  );
  const pauseStartedAtRef = useRef<number | null>(null);
  const savedPageRef = useRef<number>(initialProgress?.page ?? 0);
  // §47 scratch area (exams only, memory-only content, kept in this
  // parent so it survives the pause unmount and is never persisted).
  const [scratchOpen, setScratchOpen] = useState(false);
  const [scratchClearSignal, setScratchClearSignal] = useState(0);
  const [scratchState, setScratchState] = useState<ScratchState>({ strokes: [], notes: '' });

  const totalPages = isExam ? Math.max(1, Math.ceil(allQuestions.length / PAGE_SIZE)) : 1;

  useEffect(() => {
    setPage(0);
  }, [onlyMistakes]);

  // Reset local state when switching between the full quiz and mistakes-only practice.
  useEffect(() => {
    const progress = getQuizProgress(playerKey);
    setAnswers({ ...progress.answers });
    setFlagged([...progress.flagged]);
    // §35.3: keep a checked review sheet locked on (re)open.
    setChecked(quiz?.kind === 'review' && !onlyMistakes ? progress.checked : false);
    setPage(0);
    setElapsedSeconds(null);
    startedAtRef.current = Date.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerKey]);

  // Autosave answers/flags + resume pointer.
  useEffect(() => {
    if (!quiz || checked || paused) return;
    saveQuizProgress(playerKey, { answers, flagged, checked: false, page });
    if (!onlyMistakes) setResume({ kind: quiz.kind, id: quiz.id, ts: Date.now() });
  }, [answers, flagged, checked, paused, page, quiz, playerKey, onlyMistakes]);

  // Exam countdown. §46: it never advances while paused.
  useEffect(() => {
    if (!clockOn || checked || timeUpOpen || paused) return;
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
  }, [clockOn, checked, timeUpOpen, paused]);

  if (!quiz) return <NotFoundPage />;

  const answeredCount = allQuestions.filter((q) => answers[q.id] !== undefined).length;
  const unansweredCount = allQuestions.length - answeredCount;
  const correctCount = countCorrect(answers, allQuestions);
  const resultPercent = percent(correctCount, allQuestions.length);
  const band = scoreBand(resultPercent);

  const groupsByQuestionId = new Map<string, { title: string; text: string }>();
  if (!onlyMistakes && !isExam) {
    for (const group of getGroups(quiz)) {
      if (group.passage) {
        for (const q of group.questions) {
          groupsByQuestionId.set(q.id, group.passage);
        }
      }
    }
  } else if (!onlyMistakes && isExam) {
    for (const group of getGroups(quiz)) {
      if (group.passage) {
        for (const q of group.questions) {
          groupsByQuestionId.set(q.id, group.passage);
        }
      }
    }
  }

  const pageQuestions = isExam
    ? allQuestions.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE)
    : allQuestions;

  const visibleItems: VisibleItem[] = pageQuestions.map((question, i) => ({
    question,
    number: isExam ? page * PAGE_SIZE + i + 1 : i + 1,
    passage: groupsByQuestionId.get(question.id),
  }));

  const selectAnswer = (questionId: string, optionIndex: number) => {
    if (checked) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const toggleFlag = (questionId: string) => {
    setFlagged((prev) =>
      prev.includes(questionId) ? prev.filter((x) => x !== questionId) : [...prev, questionId],
    );
  };

  const persistPauseState = (next: {
    paused: boolean;
    pausedSecondsLeft: number | null;
    totalPausedSeconds: number;
    page: number;
  }) => {
    saveQuizProgress(playerKey, {
      answers,
      flagged,
      checked: false,
      paused: next.paused,
      pausedSecondsLeft: next.pausedSecondsLeft,
      totalPausedSeconds: next.totalPausedSeconds,
      page: next.page,
    });
  };

  const pauseExam = () => {
    if (!isExam || !clockOn || checked || paused) return;
    pauseStartedAtRef.current = Date.now();
    savedPageRef.current = page;
    // §46.4: stop any spoken narration at once.
    try {
      hebrewNarrator.stop();
    } catch {
      /* ignore */
    }
    setPausedSecondsLeft(secondsLeft);
    setPaused(true);
    persistPauseState({
      paused: true,
      pausedSecondsLeft: secondsLeft,
      totalPausedSeconds,
      page,
    });
  };

  const resumeExam = () => {
    if (!paused) return;
    const extra = pauseStartedAtRef.current
      ? Math.max(0, Math.floor((Date.now() - pauseStartedAtRef.current) / 1000))
      : 0;
    const nextTotalPaused = totalPausedSeconds + extra;
    const restoredLeft = pausedSecondsLeft ?? secondsLeft;
    pauseStartedAtRef.current = null;
    setTotalPausedSeconds(nextTotalPaused);
    setSecondsLeft(restoredLeft);
    setPage(savedPageRef.current);
    setPaused(false);
    persistPauseState({
      paused: false,
      pausedSecondsLeft: restoredLeft,
      totalPausedSeconds: nextTotalPaused,
      page: savedPageRef.current,
    });
  };

  const endExamEarly = () => {
    // §46.1: same unanswered warning as the normal check flow.
    if (unansweredCount > 0) {
      setUnansweredOpen(true);
    } else {
      doCheck();
    }
  };

  const doCheck = () => {
    // §47.3: ending the attempt clears the scratch content.
    setScratchClearSignal((n) => n + 1);
    setChecked(true);
    setUnansweredOpen(false);
    setTimeUpOpen(false);
    setElapsedSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000));
    saveQuizProgress(playerKey, {
      answers,
      flagged,
      checked: true,
      paused: false,
      pausedSecondsLeft: null,
      totalPausedSeconds,
      page,
    });
    if (!onlyMistakes) recordQuizResult(quiz.id, resultPercent);
  };

  const tryAgain = () => {
    setScratchClearSignal((n) => n + 1);
    setAnswers({});
    setFlagged([]);
    setChecked(false);
    setPage(0);
    setElapsedSeconds(null);
    setPaused(false);
    setPausedSecondsLeft(null);
    setTotalPausedSeconds(0);
    pauseStartedAtRef.current = null;
    startedAtRef.current = Date.now();
    saveQuizProgress(playerKey, {
      answers: {},
      flagged: [],
      checked: false,
      paused: false,
      pausedSecondsLeft: null,
      totalPausedSeconds: 0,
      page: 0,
    });
    if (isExam && withClock) {
      setClockOn(true);
      setSecondsLeft((quiz.timeLimitMinutes ?? 70) * 60);
    }
  };

  const onCheckClick = () => {
    if (unansweredCount > 0) {
      setUnansweredOpen(true);
    } else {
      doCheck();
    }
  };

  const breakdown = (() => {
    const map = new Map<string, { correct: number; total: number }>();
    for (const q of allQuestions) {
      const entry = map.get(q.topicId) ?? { correct: 0, total: 0 };
      entry.total += 1;
      if (answers[q.id] === q.correctIndex) entry.correct += 1;
      map.set(q.topicId, entry);
    }
    return [...map.entries()];
  })();

  const mistakes = allQuestions.filter((q) => answers[q.id] !== q.correctIndex);
  const printPath =
    quiz.kind === 'exam' ? `/exams/${quiz.id}/print` : `/review/${quiz.id}/print`;
  const listPath = quiz.kind === 'exam' ? '/exams' : '/review';
  const onLastPage = !isExam || page >= totalPages - 1;

  const jumpToQuestion = (index: number) => {
    const targetPage = Math.floor(index / PAGE_SIZE);
    setPage(targetPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <p>
        <Link to={quiz.kind === 'exam' ? `/exams/${quiz.id}` : `/review/${quiz.id}`}>
          ← {quiz.title}
        </Link>{' '}
        · {quiz.id.startsWith('sheet-combined') ? he.review.domainsPill : trackName(quiz.track)}
        {onlyMistakes ? ` · ${he.quiz.practiceMistakes}` : ''}
      </p>
      <h1 className="page-title">{quiz.title}</h1>

      {hadSavedAnswers && !checked ? (
        <div className="resume-notice" role="status">
          💾 {he.quiz.resumeNotice}
        </div>
      ) : null}

      <div className="quiz-sticky-bar" aria-live="polite">
        <span>{format(he.quiz.answeredOf, { answered: answeredCount, total: allQuestions.length })}</span>
        <div className="progress-track" aria-hidden="true">
          <div
            className="progress-fill"
            style={{
              width: `${allQuestions.length ? Math.round((answeredCount / allQuestions.length) * 100) : 0}%`,
            }}
          />
        </div>
        {isExam && clockOn && !checked ? (
          <>
            <span>⏱️ {format(he.quiz.timeLeft, { time: formatClock(paused ? (pausedSecondsLeft ?? secondsLeft) : secondsLeft) })}</span>
            {!paused ? (
              <button type="button" className="button small" onClick={pauseExam}>
                ⏸ {he.quiz.pauseExam}
              </button>
            ) : null}
          </>
        ) : null}
        {isExam ? (
          <span>
            {format(he.quiz.unansweredSummary, { n: unansweredCount })} ·{' '}
            {format(he.quiz.flaggedSummary, { n: flagged.length })}
          </span>
        ) : null}
        {isExam && !checked && !paused ? (
          <button
            type="button"
            className="button small scratch-toggle-btn"
            aria-expanded={scratchOpen}
            onClick={() => setScratchOpen((v) => !v)}
          >
            ✏️ {he.quiz.scratchToggle}
          </button>
        ) : null}
      </div>

      {checked ? (
        <section className="card results-card" aria-live="polite">
          <Confetti active={resultPercent >= 70} />
          <h2>{he.quiz.results}</h2>
          <div className="results-percent">{format(he.quiz.percent, { n: resultPercent })}</div>
          <p>{format(he.quiz.correctOf, { correct: correctCount, total: allQuestions.length })}</p>
          <p>
            <strong>{he.quiz.scoreBand[band]}</strong>
          </p>
          {quiz.kind === 'review'
            ? (() => {
                const b = computeDomainBreakdown(allQuestions, answers);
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
              })()
            : null}
          {elapsedSeconds !== null ? (
            <p>
              {he.quiz.timeTaken}: {formatClock(elapsedSeconds)}
            </p>
          ) : null}
          {isExam && (totalPausedSeconds > 0 || paused) ? (
            <p>
              {he.quiz.pausedTimeTaken}: {formatClock(totalPausedSeconds)}
            </p>
          ) : null}
          {isExam ? (
            <div style={{ textAlign: 'start', marginTop: 16 }}>
              <h3>{he.quiz.breakdown}</h3>
              {breakdown.map(([topicId, entry]) => {
                const pct = percent(entry.correct, entry.total);
                return (
                  <div key={topicId} className="breakdown-row">
                    <span>{topicName(topicId as TopicId)}</span>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    <span>{pct}%</span>
                  </div>
                );
              })}
              <h3>{he.quiz.mistakesTitle}</h3>
              {mistakes.length === 0 ? (
                <p>{he.quiz.noMistakes}</p>
              ) : (
                <ul>
                  {mistakes.map((q) => (
                    <li key={q.id}>
                      {topicName(q.topicId)}: {q.stem}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
          <p>{he.quiz.lockedNotice}</p>
          <div className="results-actions">
            {/* §35.1: retry / wrong-only practice are removed on review
                sheets. Exams (section 7) keep their current actions. */}
            {quiz.kind === 'exam' ? (
              <>
                <button type="button" className="button primary" onClick={tryAgain}>
                  ↻ {he.common.tryAgain}
                </button>
                {mistakes.length > 0 ? (
                  <Link className="button" to={`${location.pathname}?only=1`}>
                    {he.quiz.practiceMistakes}
                  </Link>
                ) : null}
              </>
            ) : null}
            <Link className="button" to={printPath}>
              🖨️ {he.quiz.printResults}
            </Link>
            <Link className="button" to={listPath}>
              ← {he.common.backToList}
            </Link>
          </div>
        </section>
      ) : null}

      {/* §46: while paused nothing solvable is in the DOM at all. */}
      {paused ? (
        <section className="card exam-paused-panel" aria-live="polite">
          <Mascot className="exam-paused-mascot" mood="explaining" />
          <h2>{quiz.title}</h2>
          <p>{he.quiz.pausedLine}</p>
          <p>
            ⏱️ {format(he.quiz.timeLeft, { time: formatClock(pausedSecondsLeft ?? secondsLeft) })}
          </p>
          <p>
            {format(he.quiz.answeredOf, { answered: answeredCount, total: allQuestions.length })} ·{' '}
            {format(he.quiz.flaggedSummary, { n: flagged.length })}
          </p>
          <div className="chip-row">
            <button type="button" className="button primary" onClick={resumeExam}>
              ▶ {he.quiz.resumeExam}
            </button>
            <button type="button" className="button" onClick={endExamEarly}>
              {he.quiz.endEarly}
            </button>
          </div>
        </section>
      ) : null}

      {/* §47: scratch area beside the questions on wide screens,
          below them on phones; hidden while paused (with the
          questions) and after the check. Exams only. */}
      {isExam && !checked && !paused && scratchOpen ? (
        <ScratchPad
          clearSignal={scratchClearSignal}
          onClose={() => setScratchOpen(false)}
          state={scratchState}
          onStateChange={setScratchState}
        />
      ) : null}

      {!paused && visibleItems.map((item, idx) => {
        const showPassage =
          item.passage &&
          (idx === 0 || visibleItems[idx - 1].passage?.title !== item.passage.title);
        return (
          <div key={item.question.id}>
            {showPassage && item.passage ? (
              <section className="card passage-card">
                <h2>📖 {item.passage.title}</h2>
                <p className="passage-text">{item.passage.text}</p>
                <NarrateButton
                  text={buildPassageNarrationText(item.passage.title, item.passage.text)}
                  label={he.narration.readPassage}
                />
              </section>
            ) : null}
            <QuestionCard
              question={item.question}
              number={item.number}
              selected={answers[item.question.id]}
              onSelect={(optionIndex) => selectAnswer(item.question.id, optionIndex)}
              locked={checked}
              flagged={flagged.includes(item.question.id)}
              onToggleFlag={isExam && !checked ? () => toggleFlag(item.question.id) : undefined}
            />
          </div>
        );
      })}

      {isExam && !checked && !paused ? (
        <section className="card">
          <h2>{he.quiz.navigator}</h2>
          <div className="navigator">
            {allQuestions.map((q, index) => {
              const state = answers[q.id] !== undefined ? 'answered' : '';
              const current = page === Math.floor(index / PAGE_SIZE) ? 'current' : '';
              const flaggedCell = flagged.includes(q.id) ? 'flagged-cell' : '';
              return (
                <button
                  key={q.id}
                  type="button"
                  className={`${state} ${current} ${flaggedCell}`.trim()}
                  aria-label={`${format(he.quiz.questionNumber, { n: index + 1 })} – ${
                    answers[q.id] !== undefined ? he.quiz.answered : he.quiz.unanswered
                  }`}
                  onClick={() => jumpToQuestion(index)}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
          <div className="pager-row">
            <button
              type="button"
              className="button"
              disabled={page <= 0}
              onClick={() => {
                setPage((p) => Math.max(0, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              ← {he.quiz.prevPage}
            </button>
            <span>{format(he.quiz.pageOf, { page: page + 1, pages: totalPages })}</span>
            <button
              type="button"
              className="button"
              disabled={page >= totalPages - 1}
              onClick={() => {
                setPage((p) => Math.min(totalPages - 1, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              {he.quiz.nextPage} ←
            </button>
          </div>
          <p>
            {unansweredCount === 0 ? he.quiz.allAnswered : format(he.quiz.unansweredSummary, { n: unansweredCount })}
            {' · '}
            {format(he.quiz.flaggedSummary, { n: flagged.length })}
          </p>
          {onLastPage ? (
            <button type="button" className="button primary" onClick={onCheckClick}>
              ✓ {he.quiz.checkAnswers}
            </button>
          ) : null}
        </section>
      ) : null}

      {!isExam && !checked && !paused ? (
        <div className="pager-row">
          <span>{format(he.quiz.answeredOf, { answered: answeredCount, total: allQuestions.length })}</span>
          <button type="button" className="button primary" onClick={onCheckClick}>
            ✓ {he.quiz.checkAnswers}
          </button>
        </div>
      ) : null}

      <Modal
        open={unansweredOpen}
        title={he.quiz.unansweredTitle}
        onClose={() => setUnansweredOpen(false)}
        footer={
          <>
            <button type="button" className="button primary" onClick={() => setUnansweredOpen(false)}>
              {he.quiz.backToComplete}
            </button>
            <button type="button" className="button" onClick={doCheck}>
              {he.quiz.checkAnyway}
            </button>
          </>
        }
      >
        <p>{format(he.quiz.unansweredBody, { n: unansweredCount })}</p>
        {isExam ? (
          <p>
            {format(he.quiz.unansweredSummary, { n: unansweredCount })} ·{' '}
            {format(he.quiz.flaggedSummary, { n: flagged.length })}
          </p>
        ) : null}
      </Modal>

      <Modal
        open={timeUpOpen}
        title={he.quiz.timeUpTitle}
        onClose={() => {
          setTimeUpOpen(false);
          setClockOn(false);
        }}
        footer={
          <>
            <button
              type="button"
              className="button primary"
              onClick={() => {
                setTimeUpOpen(false);
                setClockOn(false);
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

      {/* Keep letter helper referenced for screen-reader text in results */}
      <span className="no-print" hidden>
        {OPTION_LETTERS.join(' ')}
      </span>
    </div>
  );
}
