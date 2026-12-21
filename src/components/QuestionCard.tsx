import { useState } from 'react';
import { format, he } from '../i18n/he';
import {
  buildQuestionNarrationText,
  buildStructuredExplanation,
  buildWalkthroughSteps,
} from '../lib/explanation';
import { domainOfTopicLabel } from '../lib/domains';
import NarrateButton from './NarrateButton';
import type { Question } from '../types';
import FigureView from './FigureView';
import MathText from './MathText';
import StepPlayer from './StepPlayer';

export const OPTION_LETTERS = ['א', 'ב', 'ג', 'ד'] as const;

interface QuestionCardProps {
  question: Question;
  number: number;
  selected: number | undefined;
  onSelect: (optionIndex: number) => void;
  locked?: boolean;
  flagged?: boolean;
  onToggleFlag?: () => void;
}

export default function QuestionCard({
  question,
  number,
  selected,
  onSelect,
  locked = false,
  flagged = false,
  onToggleFlag,
}: QuestionCardProps) {
  const [showPlayer, setShowPlayer] = useState(false);
  const structured = locked ? buildStructuredExplanation(question) : null;
  return (
    <fieldset className="question-card">
      <legend className="question-title">
        {format(he.quiz.questionNumber, { n: number })}
        <span className="domain-badge">{domainOfTopicLabel(question.topicId)}</span>
        {flagged ? <span className="flag-badge">🚩 {he.quiz.flagged}</span> : null}
      </legend>

      <p className="question-stem">
        <MathText text={question.stem} />
      </p>

      {question.figure ? (
        <div className="question-figure">
          <FigureView figure={question.figure} />
        </div>
      ) : null}

      <div className="options">
        {question.options.map((option, index) => {
          const isSelected = selected === index;
          const isCorrect = index === question.correctIndex;
          const classes = [
            'option-card',
            locked && isCorrect ? 'is-correct' : '',
            locked && isSelected && !isCorrect ? 'is-wrong' : '',
            isSelected && !locked ? 'is-selected' : '',
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <label key={index} className={classes}>
              <input
                type="radio"
                name={question.id}
                value={index}
                checked={isSelected}
                disabled={locked}
                onChange={() => onSelect(index)}
              />
              <span className="option-letter" aria-hidden="true">
                {OPTION_LETTERS[index]}
              </span>
              {option.figure ? (
                <FigureView figure={option.figure} label={`אפשרות ${OPTION_LETTERS[index]}`} className="option-figure" />
              ) : (
                <span className="option-text">
                  <MathText text={option.text ?? ''} />
                </span>
              )}
              {locked && isCorrect ? <span className="option-mark" aria-hidden="true">✓</span> : null}
              {locked && isSelected && !isCorrect ? <span className="option-mark" aria-hidden="true">✗</span> : null}
            </label>
          );
        })}
      </div>

      <div className="question-actions">
        <NarrateButton
          text={buildQuestionNarrationText(question)}
          label={he.narration.readQuestion}
        />
        {onToggleFlag ? (
          <button
            type="button"
            className={flagged ? 'chip-button active' : 'chip-button'}
            aria-pressed={flagged}
            onClick={onToggleFlag}
          >
            🚩 {flagged ? he.quiz.unflagQuestion : he.quiz.flagQuestion}
          </button>
        ) : null}
      </div>

      {locked && structured ? (
        <div className="feedback-box">
          <p>
            <strong>🎯 {he.walkthrough.goal}</strong>{' '}
            <MathText text={structured.goal} />
          </p>
          <p>
            <strong>👣 {he.walkthrough.stepsTitle}</strong>
          </p>
          <ol className="explanation-steps">
            {structured.steps.map((step) => (
              <li key={step}>
                <MathText text={step} />
              </li>
            ))}
          </ol>
          <p>
            <strong>🧹 {he.walkthrough.eliminateTitle}</strong>{' '}
            <MathText text={structured.eliminate} />
          </p>
          <p>
            <strong>🏁 {he.walkthrough.conclusionTitle}</strong>{' '}
            <MathText text={structured.conclusion} />
          </p>
          <button
            type="button"
            className="chip-button"
            aria-expanded={showPlayer}
            onClick={() => setShowPlayer((v) => !v)}
          >
            🎬 {showPlayer ? he.walkthrough.hideAnimated : he.walkthrough.showAnimated}
          </button>
          {showPlayer ? (
            <StepPlayer steps={buildWalkthroughSteps(question)} title={he.walkthrough.showAnimated} />
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}
