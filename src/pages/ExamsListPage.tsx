import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { trackName } from '../config/exam';
import type { TrackId } from '../config/exam';
import { quizzes } from '../data/content';
import type { Quiz } from '../types';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, getCurrentLanguageCode, he } from '../i18n/he';
import { getQuizProgress } from '../lib/storage';
import { currentContentSet, isGiftedView, quizBelongsToView } from '../lib/siteTrack';

type TrackFilter = TrackId | 'all';

function ExamCard({ quiz }: { quiz: Quiz }) {
  const progress = getQuizProgress(quiz.id);
  return (
    <div className="card quiz-card">
      <h3>{quiz.title}</h3>
      <p>{quiz.description}</p>
      <div className="chip-row">
        <span className="chip">{trackName(quiz.track)}</span>
        <span className="chip">{format(he.exams.questionsTotal, { n: quiz.questionIds.length })}</span>
        <span className="chip">{quiz.timeLimitMinutes ?? quiz.estimatedMinutes} {he.common.minutes}</span>
      </div>
      <p>
        {progress.best !== null ? (
          <>
            <span className="badge-best">{format(he.exams.bestBadge, { n: progress.best })}</span>
            {progress.last !== null ? ` · ${format(he.exams.lastBadge, { n: progress.last })}` : ''}
          </>
        ) : (
          he.exams.notTried
        )}
      </p>
      <Link className="button primary" to={`/exams/${quiz.id}`}>
        {he.exams.start}
      </Link>
    </div>
  );
}

export default function ExamsListPage() {
  useStoreVersion();
  const [track, setTrack] = useState<TrackFilter>('all');
  // §56.1: the library filters by the item's content set for the view.
  const giftedView = isGiftedView();
  const viewSet = currentContentSet();

  const exams = useMemo(
    () =>
      quizzes.filter(
        (q) =>
          q.kind === 'exam' &&
          quizBelongsToView(q, viewSet) &&
          (giftedView || track === 'all' || q.track === track),
      ),
    [track, giftedView, viewSet],
  );

  // §61.2: while the view's set is empty, only the title, the neutral
  // empty-state message and the footer disclaimer are shown.
  if (giftedView && exams.length === 0) {
    return (
      <div>
        <h1 className="page-title">{he.exams.title}</h1>
        <p className="empty-state">{he.nav.emptyState}</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">{he.exams.title}</h1>
      <p className="page-subtitle">{he.exams.subtitle}</p>
      {getCurrentLanguageCode() !== 'he' ? (
        <p className="hebrew-content-note" role="note">
          {he.exams.hebrewNote}
        </p>
      ) : null}

      <div className="filters" role="group" aria-label={he.exams.stageA}>
        <button
          type="button"
          className={track === 'all' ? 'chip-button active' : 'chip-button'}
          aria-pressed={track === 'all'}
          onClick={() => setTrack('all')}
        >
          {he.common.all}
        </button>
        <button
          type="button"
          className={track === 'stage-a' ? 'chip-button active' : 'chip-button'}
          aria-pressed={track === 'stage-a'}
          onClick={() => setTrack('stage-a')}
        >
          {he.exams.stageA}
        </button>
        <button
          type="button"
          className={track === 'stage-b' ? 'chip-button active' : 'chip-button'}
          aria-pressed={track === 'stage-b'}
          onClick={() => setTrack('stage-b')}
        >
          {he.exams.stageB}
        </button>
      </div>

      <div className="grid-cards">
        {exams.map((quiz) => (
          <ExamCard key={quiz.id} quiz={quiz} />
        ))}
      </div>
    </div>
  );
}
