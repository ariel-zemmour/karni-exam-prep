import { Link } from 'react-router-dom';
import FigureView from '../components/FigureView';
import Mascot from '../components/Mascot';
import { OPTION_LETTERS } from '../components/QuestionCard';
import { he } from '../i18n/he';
import { getJSON, getName } from '../lib/storage';
import type { ReviewEntry } from '../games/meta';
import NotFoundPage from './NotFoundPage';

interface StoredGameReview {
  gameName: string;
  score: number;
  correct: number;
  total: number;
  entries: ReviewEntry[];
}

/** Print view of the last finished game's review (§20.3). */
export default function GamePrintPage() {
  const stored = getJSON<StoredGameReview | null>('lastGameReview', null);
  if (!stored || !Array.isArray(stored.entries)) return <NotFoundPage />;

  const name = getName();
  const today = new Intl.DateTimeFormat('he-IL').format(new Date());

  return (
    <div>
      <div className="print-controls no-print">
        <Link to="/games">← {he.common.backToGames}</Link>
        <button type="button" className="button primary" onClick={() => window.print()}>
          🖨️ {he.printSheet.printButton}
        </button>
      </div>
      <section className="print-sheet" aria-label={stored.gameName}>
        <div className="print-title-row">
          <Mascot className="print-mascot" mood="cheering" />
          <h1>
            {stored.gameName} — {he.games.reviewTitle}
          </h1>
        </div>
        <p>
          {name ? `${name} · ` : ''}
          {today} · {he.games.correct}: {stored.correct} {he.common.of} {stored.total}
        </p>
        {stored.entries.map((entry, entryIndex) => (
          <article key={entryIndex} className="print-question">
            <h3>
              {entryIndex + 1}. {entry.stem}
            </h3>
            {entry.figure ? <FigureView figure={entry.figure} /> : null}
            {entry.options ? (
              <ol className="print-options">
                {entry.options.map((option, optionIndex) => (
                  <li key={optionIndex}>
                    <strong>
                      {OPTION_LETTERS[optionIndex]}. {option.text ?? ''}
                    </strong>
                    {option.figure ? <FigureView figure={option.figure} /> : null}
                    {optionIndex === entry.correctIndex ? ` ✓ ${he.games.correctMark}` : ''}
                    {entry.selectedIndex === optionIndex &&
                    optionIndex !== entry.correctIndex
                      ? ` ✗ ${he.games.wrongMark}`
                      : ''}
                  </li>
                ))}
              </ol>
            ) : (
              <p>
                {he.games.yourAnswer}: {entry.childText ?? he.games.unanswered} ·{' '}
                {he.games.correctAnswerLabel}: {entry.correctText}
                {entry.childFigure ? <FigureView figure={entry.childFigure} /> : null}
                {entry.correctFigure ? <FigureView figure={entry.correctFigure} /> : null}
              </p>
            )}
            <p>
              <strong>
                {entry.isCorrect ? `✓ ${he.games.correctMark}` : `✗ ${he.games.wrongMark}`}
              </strong>{' '}
              {entry.explanation}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
