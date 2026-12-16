import { Link, useParams } from 'react-router-dom';
import { getQuiz } from '../data/content';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import { getQuizProgress } from '../lib/storage';
import NotFoundPage from './NotFoundPage';

export default function ReviewModePage() {
  useStoreVersion();
  const { id } = useParams();
  const quiz = id ? getQuiz(id) : undefined;

  if (!quiz || quiz.kind !== 'review') return <NotFoundPage />;

  const progress = getQuizProgress(quiz.id);

  return (
    <div>
      <p>
        <Link to="/review">← {he.review.title}</Link>
      </p>
      <h1 className="page-title">{quiz.title}</h1>
      <p className="page-subtitle">{quiz.description}</p>

      <div className="card">
        <div className="chip-row">
          <span className="chip">{he.review.domainsPill}</span>
          {quiz.level ? <span className="chip">{he.common.level} {quiz.level}</span> : null}
          <span className="chip">{format(he.review.questionsCount, { n: quiz.questionIds.length })}</span>
          <span className="chip">{he.review.estimated}: {quiz.estimatedMinutes} {he.common.minutes}</span>
        </div>
        <p>
          {he.review.progressLabel}:{' '}
          {progress.completed && progress.best !== null ? (
            <span className="badge-best">{format(he.exams.bestBadge, { n: progress.best })}</span>
          ) : Object.keys(progress.answers).length > 0 ? (
            he.common.inProgress
          ) : (
            he.common.notStarted
          )}
        </p>
      </div>

      <h2 className="section-title">{he.review.chooseMode}</h2>
      <div className="mode-cards">
        <div className="card mode-card">
          <h2>💻 {he.review.computer}</h2>
          <p>{he.review.computerDesc}</p>
          <Link className="button primary" to={`/review/${quiz.id}/computer`}>
            {he.review.startComputer}
          </Link>
        </div>
        <div className="card mode-card">
          <h2>🖨️ {he.review.print}</h2>
          <p>{he.review.printDesc}</p>
          <Link className="button" to={`/review/${quiz.id}/print`}>
            {he.review.startPrint}
          </Link>
        </div>
      </div>
    </div>
  );
}
