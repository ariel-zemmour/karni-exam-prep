import { useMemo, useState } from 'react';
import FigureView from '../components/FigureView';
import MathText from '../components/MathText';
import { OPTION_LETTERS } from '../components/QuestionCard';
import { he } from '../i18n/he';
import type { ReviewEntry } from './meta';

/**
 * End-of-game review (§20.2): every asked item in order, wrong answers
 * first, with the child's answer, the correct answer, a ✓/✗ mark with
 * text, and the audited explanation. A filter shows only the wrong ones.
 * Layout mirrors the quiz computer-mode review (stem → options → feedback).
 */
export default function GameReview({ entries }: { entries: ReviewEntry[] }) {
  const [wrongOnly, setWrongOnly] = useState(false);

  const sorted = useMemo(() => {
    const wrong = entries.filter((e) => !e.isCorrect);
    const right = entries.filter((e) => e.isCorrect);
    return [...wrong, ...right];
  }, [entries]);

  const visible = wrongOnly ? sorted.filter((e) => !e.isCorrect) : sorted;
  if (entries.length === 0) return null;

  return (
    <section className="game-review" aria-label={he.games.reviewTitle}>
      <div className="game-review-head">
        <h3 style={{ margin: 0 }}>{he.games.reviewTitle}</h3>
        <button
          type="button"
          className={wrongOnly ? 'chip-button active small-chip' : 'chip-button small-chip'}
          aria-pressed={wrongOnly}
          onClick={() => setWrongOnly((v) => !v)}
        >
          {wrongOnly ? he.games.showAllAnswers : he.games.wrongOnly}
        </button>
      </div>

      {visible.map((entry, entryIndex) => (
        <article
          key={entryIndex}
          className={`card game-review-item ${entry.isCorrect ? 'is-correct' : 'is-wrong'}`}
        >
          <p className="question-stem">
            <MathText text={entry.stem} />
          </p>
          {entry.figure ? (
            <div className="question-figure">
              <FigureView figure={entry.figure} />
            </div>
          ) : null}

          {entry.options ? (
            <div className="options">
              {entry.options.map((option, optionIndex) => {
                const isCorrectOption = optionIndex === entry.correctIndex;
                const isChildWrong =
                  entry.selectedIndex === optionIndex && optionIndex !== entry.correctIndex;
                const classes = [
                  'option-card',
                  isCorrectOption ? 'is-correct' : '',
                  isChildWrong ? 'is-wrong' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <div key={optionIndex} className={classes}>
                    <span className="option-letter" aria-hidden="true">
                      {OPTION_LETTERS[optionIndex]}
                    </span>
                    {option.figure ? (
                      <FigureView figure={option.figure} className="option-figure" />
                    ) : (
                      <span className="option-text">
                        <MathText text={option.text ?? ''} />
                      </span>
                    )}
                    {isCorrectOption ? (
                      <span className="option-mark" aria-hidden="true">✓</span>
                    ) : null}
                    {isChildWrong ? (
                      <span className="option-mark" aria-hidden="true">✗</span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="game-review-answers">
              <p>
                <strong>{he.games.yourAnswer}:</strong>{' '}
                {entry.childFigure ? (
                  <FigureView figure={entry.childFigure} className="option-figure" />
                ) : (
                  (entry.childText ?? he.games.unanswered)
                )}
              </p>
              <p>
                <strong>{he.games.correctAnswerLabel}:</strong>{' '}
                {entry.correctFigure ? (
                  <FigureView figure={entry.correctFigure} className="option-figure" />
                ) : (
                  entry.correctText
                )}
              </p>
            </div>
          )}

          <div className="feedback-box" role="status">
            <p>
              <strong>
                {entry.isCorrect
                  ? `✓ ${he.games.correctMark}`
                  : `✗ ${he.games.wrongMark}`}
              </strong>
            </p>
            <p>
              <MathText text={entry.explanation} />
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
