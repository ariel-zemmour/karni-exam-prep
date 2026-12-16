import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import FigureView from '../components/FigureView';
import Mascot from '../components/Mascot';
import { OPTION_LETTERS } from '../components/QuestionCard';
import { topicName } from '../config/exam';
import { getGroups, getQuiz } from '../data/content';
import { format, he } from '../i18n/he';
import { domainOfTopicLabel } from '../lib/domains';
import { getName } from '../lib/storage';
import NotFoundPage from './NotFoundPage';

export default function PrintPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const quiz = id ? getQuiz(id) : undefined;

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const answersOnly = searchParams.get('answers') === '1';
  const [includeAnswers, setIncludeAnswers] = useState(false);

  if (!quiz) return <NotFoundPage />;

  const name = getName();
  const today = new Intl.DateTimeFormat('he-IL').format(new Date());
  const groups = getGroups(quiz);
  let counter = 0;
  const numberedRefs = new Map<string, number>();
  for (const group of groups) {
    for (const q of group.questions) {
      counter += 1;
      numberedRefs.set(q.id, counter);
    }
  }

  const answerKey = (
    <section className="print-sheet page-break" aria-label={he.printSheet.answerKey}>
      <h2>{he.printSheet.answerKey}</h2>
      <p>{he.printSheet.answerKeyNote}</p>
      <div className="answer-key-grid">
        {groups.flatMap((group) =>
          group.questions.map((q) => {
            const n = numberedRefs.get(q.id) ?? 0;
            const correct = q.options[q.correctIndex];
            return (
              <div key={q.id}>
                {n}. {OPTION_LETTERS[q.correctIndex]}
                {correct?.text ? ` – ${correct.text}` : ''}
              </div>
            );
          }),
        )}
      </div>
    </section>
  );

  return (
    <div>
      <div className="print-controls no-print">
        <Link to={quiz.kind === 'exam' ? `/exams/${quiz.id}` : `/review/${quiz.id}`}>
          ← {quiz.title}
        </Link>
        {!answersOnly ? (
          <label>
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(e) => setIncludeAnswers(e.target.checked)}
            />{' '}
            {he.printSheet.includeAnswers}
          </label>
        ) : null}
        {!answersOnly ? (
          <button
            type="button"
            className="button"
            onClick={() => navigate(`${location.pathname}?answers=1`)}
          >
            {he.printSheet.printAnswersOnly}
          </button>
        ) : (
          <button
            type="button"
            className="button"
            onClick={() => navigate(location.pathname)}
          >
            ← {he.common.back}
          </button>
        )}
        <button type="button" className="button primary" onClick={() => window.print()}>
          🖨️ {he.printSheet.printButton}
        </button>
      </div>

      {!answersOnly ? (
        <section className="print-sheet" aria-label={quiz.title}>
          <div className="print-title-row">
            <Mascot className="print-mascot" mood="happy" />
            <h1>{quiz.title}</h1>
          </div>
          <div className="print-header-fields">
            <span className="print-field">
              {he.printSheet.nameLabel}: <span className="print-field-line">{name || ' '}</span>
            </span>
            <span className="print-field">
              {he.printSheet.dateLabel}: <span className="print-field-line">{today}</span>
            </span>
            <span className="print-field">
              {he.printSheet.scoreLabel}: <span className="print-field-line"> </span>
            </span>
          </div>

          <h2>{he.printSheet.instructionsTitle}</h2>
          <p>{he.printSheet.instructions}</p>

          {groups.map((group, groupIndex) => (
            <div key={`${group.topicId}-${groupIndex}`}>
              {group.passage ? (
                <section className="print-question">
                  <h3>
                    {he.printSheet.passageLabel}: {group.passage.title}
                  </h3>
                  <p>{group.passage.text}</p>
                </section>
              ) : null}
              {quiz.kind === 'exam' ? (
                <h2>
                  {topicName(group.topicId)}
                  {group.title ? ` – ${group.title}` : ''}
                </h2>
              ) : null}
              {group.questions.map((q) => {
                const n = numberedRefs.get(q.id) ?? 0;
                return (
                  <article key={q.id} className="print-question">
                    <p>
                      <strong>{format(he.quiz.questionNumber, { n })}.</strong>{' '}
                      <span className="domain-badge">{domainOfTopicLabel(q.topicId)}</span>{' '}
                      {q.stem}
                    </p>
                    {q.figure ? (
                      <div className="question-figure">
                        <FigureView figure={q.figure} />
                      </div>
                    ) : null}
                    <div className="print-options">
                      {q.options.map((option, index) => (
                        <div key={index} className="print-option">
                          <span className="print-circle" aria-hidden="true">
                            {OPTION_LETTERS[index]}
                          </span>
                          {option.figure ? (
                            <FigureView figure={option.figure} label={`אפשרות ${OPTION_LETTERS[index]}`} className="option-figure" />
                          ) : (
                            <span>{option.text}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          ))}
        </section>
      ) : null}

      {answersOnly || includeAnswers ? answerKey : null}
    </div>
  );
}
