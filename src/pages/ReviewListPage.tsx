import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { examConfig } from '../config/exam';
import { quizzes } from '../data/content';
import type { Quiz } from '../types';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import { getQuizProgress } from '../lib/storage';
import { currentContentSet, isGiftedView, quizBelongsToView } from '../lib/siteTrack';
import type { Difficulty } from '../types';

type LevelFilter = Difficulty | 'all';
type StatusFilter = 'all' | 'notDone' | 'done';

function SheetCard({ quiz }: { quiz: Quiz }) {
  const progress = getQuizProgress(quiz.id);
  const levelShort =
    examConfig.levels.find((l) => l.value === quiz.level)?.short ?? '';
  return (
    <div className="card quiz-card">
      <h3>{quiz.title}</h3>
      <p>{quiz.description}</p>
      <div className="chip-row">
        {quiz.level ? <span className="chip">{levelShort}</span> : null}
        <span className="chip">
          {format(he.review.combinedCount, { n: quiz.questionIds.length })}
        </span>
        <span className="chip">{he.review.domainsPill}</span>
      </div>
      {progress.completed ? (
        <p>
          <span className="badge-best">
            ✓ {he.review.completed}
            {progress.best !== null
              ? ` · ${format(he.review.bestScoreFull, { n: progress.best })}`
              : ''}
          </span>
        </p>
      ) : null}
      <div className="chip-row">
        {/* §35.3: a completed sheet opens the locked review, never a new attempt. */}
        <Link className="button small primary" to={`/review/${quiz.id}/computer`}>
          {progress.completed
            ? `👀 ${he.review.viewReview}`
            : `💻 ${he.review.computerSolve}`}
        </Link>
        <Link className="button small" to={`/review/${quiz.id}/print`}>
          🖨️ {he.review.print}
        </Link>
      </div>
    </div>
  );
}

export default function ReviewListPage() {
  useStoreVersion();
  const [level, setLevel] = useState<LevelFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  // §56.1: filter by the item's content set for the current view.
  const giftedView = isGiftedView();
  const viewSet = currentContentSet();

  const sheets = useMemo(
    () => quizzes.filter((q) => q.kind === 'review' && quizBelongsToView(q, viewSet)),
    [viewSet],
  );

  const filtered = useMemo(() => {
    return sheets.filter((quiz) => {
      if (level !== 'all' && quiz.level !== level) return false;
      const completed = getQuizProgress(quiz.id).completed;
      if (status === 'done' && !completed) return false;
      if (status === 'notDone' && completed) return false;
      return true;
    });
  }, [sheets, level, status]);

  // §61.2: while the view's set is empty, only the title, the neutral
  // empty-state message and the footer disclaimer are shown.
  if (giftedView && filtered.length === 0) {
    return (
      <div>
        <h1 className="page-title">{he.review.title}</h1>
        <p className="empty-state">{he.nav.emptyState}</p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="page-title">{he.review.title}</h1>
      <p className="page-subtitle">{he.review.subtitle}</p>

      <div className="filters">
        <label>
          {he.review.filterLevel}
          <select
            value={level}
            onChange={(e) =>
              setLevel(e.target.value === 'all' ? 'all' : (Number(e.target.value) as Difficulty))
            }
          >
            <option value="all">{he.common.all}</option>
            {examConfig.levels.map((l) => (
              <option key={l.value} value={l.value}>
                {l.short}
              </option>
            ))}
          </select>
        </label>

        <label>
          {he.review.statusLabel}
          <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}>
            <option value="all">{he.common.all}</option>
            <option value="notDone">{he.review.statusNotDone}</option>
            <option value="done">{he.review.statusDone}</option>
          </select>
        </label>
      </div>

      <p>
        <strong>{format(he.review.sheetCount, { n: filtered.length })}</strong>
      </p>

      {filtered.length === 0 ? (
        <p>{he.review.noResults}</p>
      ) : (
        <div className="grid-cards">
          {filtered.map((quiz) => (
            <SheetCard key={quiz.id} quiz={quiz} />
          ))}
        </div>
      )}

      {!giftedView ? (
        <section>
          <h2 className="section-title">{he.lev.reports}</h2>
          <div className="grid-cards">
            <div className="card quiz-card">
              <h3>{he.reportsGuide.title}</h3>
              <p>{he.reportsGuide.intro}</p>
              <Link className="button primary" to="/reports">
                {he.lev.reportsGuideCta}
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
