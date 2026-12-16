import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { examConfig, topicName, trackName } from '../config/exam';
import { getQuiz, getQuizQuestions } from '../data/content';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import { getQuizProgress } from '../lib/storage';
import NotFoundPage from './NotFoundPage';

export default function ExamStartPage() {
  useStoreVersion();
  const { id } = useParams();
  const navigate = useNavigate();
  const [withClock, setWithClock] = useState(true);
  const quiz = id ? getQuiz(id) : undefined;

  const composition = useMemo(() => {
    if (!quiz) return [];
    const counts = new Map<string, number>();
    for (const q of getQuizQuestions(quiz)) counts.set(q.topicId, (counts.get(q.topicId) ?? 0) + 1);
    return examConfig.examComposition[quiz.track].map((entry) => ({
      topicId: entry.topicId,
      count: counts.get(entry.topicId) ?? entry.count,
    }));
  }, [quiz]);

  if (!quiz || quiz.kind !== 'exam') return <NotFoundPage />;

  const progress = getQuizProgress(quiz.id);
  const minutes = quiz.timeLimitMinutes ?? examConfig.defaultExamMinutes;

  return (
    <div>
      <p>
        <Link to="/exams">← {he.exams.title}</Link>
      </p>
      <h1 className="page-title">{quiz.title}</h1>
      <p className="page-subtitle">{quiz.description}</p>

      <div className="card">
        <div className="chip-row">
          <span className="chip">{trackName(quiz.track)}</span>
          <span className="chip">{format(he.exams.questionsTotal, { n: quiz.questionIds.length })}</span>
          <span className="chip">{he.exams.timeLimit}: {minutes} {he.common.minutes}</span>
        </div>

        <h2>{he.exams.composition}</h2>
        <ul>
          {composition.map((entry) => (
            <li key={entry.topicId}>
              {topicName(entry.topicId)}: {entry.count} {he.common.questions}
            </li>
          ))}
        </ul>

        {progress.best !== null ? (
          <p>
            <span className="badge-best">{format(he.exams.bestBadge, { n: progress.best })}</span>
            {progress.last !== null ? ` · ${format(he.exams.lastBadge, { n: progress.last })}` : ''}
          </p>
        ) : (
          <p>{he.exams.notTried}</p>
        )}
      </div>

      <div className="card" style={{ marginTop: 18 }}>
        <h2>{he.exams.startTitle}</h2>
        <fieldset>
          <legend>{he.exams.chooseClock}</legend>
          <label>
            <input
              type="radio"
              name="clock"
              checked={withClock}
              onChange={() => setWithClock(true)}
            />{' '}
            ⏱️ {he.exams.withClock}
          </label>{' '}
          <label>
            <input
              type="radio"
              name="clock"
              checked={!withClock}
              onChange={() => setWithClock(false)}
            />{' '}
            {he.exams.withoutClock}
          </label>
        </fieldset>
        <p>{he.exams.clockHint}</p>
        <div className="results-actions" style={{ justifyContent: 'flex-start' }}>
          <button
            type="button"
            className="button primary"
            onClick={() => navigate(`/exams/${quiz.id}/computer?clock=${withClock ? '1' : '0'}`)}
          >
            ▶ {he.exams.start}
          </button>
          <Link className="button" to={`/exams/${quiz.id}/print`}>
            🖨️ {he.exams.printVersion}
          </Link>
        </div>
      </div>
    </div>
  );
}
