// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import React from 'react';
import { splitMathRuns } from '../src/components/MathText';
import QuestionCard from '../src/components/QuestionCard';
import { getQuizQuestions, quizById } from '../src/data/content';
import type { Question } from '../src/types';

function runs(text: string): string {
  return splitMathRuns(text)
    .map((r) => (r.math ? `[${r.text}]` : r.text))
    .join('');
}

import { evalExpression } from '../src/lib/solvers';
import { auditQuestion } from '../src/lib/audit';
import MathText from '../src/components/MathText';

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, '');
}

function baseQuestion(): Question {
  const quiz = quizById.get('exam-a-1');
  return getQuizQuestions(quiz!)[47] as Question;
}

describe('§50 stored-expression keys', () => {
  it('"25 − 154" equals −129 and is CONTRADICTORY unless −129 appears exactly once', () => {
    expect(evalExpression('25 - 154')?.toString()).toBe('-129');
    const base = baseQuestion();
    const good: Question = {
      ...base,
      id: 'test-25-154',
      stem: 'כמה זה 25 − 154?',
      options: ['-130', '-129', '129', '-128'].map((text) => ({ text })),
      correctIndex: 1,
      explanation: 'התשובה הנכונה היא ב: 25 − 154 = -129.',
    };
    const goodOutcome = auditQuestion(good);
    expect(goodOutcome.validIndices).toEqual([1]);
    expect(goodOutcome.verdict).toBe('VALID');
    const bad: Question = {
      ...good,
      options: ['-130', '129', '128', '-128'].map((text) => ({ text })),
      correctIndex: 0,
    };
    const badOutcome = auditQuestion(bad);
    expect(badOutcome.validIndices).toEqual([]);
    expect(badOutcome.verdict).toBe('CONTRADICTORY');
  });

  it('"25 − 154" displays with operands in written order inside its LTR block', () => {
    const html = renderToString(
      React.createElement(MathText, { text: 'כמה זה 25 − 154?', block: true }),
    );
    expect(html).toContain('math-block');
    expect(html).toContain('dir="ltr"');
    const text = stripTags(html);
    expect(text.indexOf('25')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf('25')).toBeLessThan(text.indexOf('−'));
    expect(text.indexOf('−')).toBeLessThan(text.indexOf('154'));
    // The question mark stays with the expression, not on its own line.
    expect(text).toContain('154?');
  });

  it('"□ + 127 = 198" has the unique solution 71, the only correct option', () => {
    const base = baseQuestion();
    const q: Question = {
      ...base,
      id: 'test-missing-127',
      stem: 'מהו המספר החסר? □ + 127 = 198',
      options: ['70', '71', '72', '198'].map((text) => ({ text })),
      correctIndex: 1,
      explanation: 'התשובה הנכונה היא ב: 198 − 127 = 71.',
    };
    const outcome = auditQuestion(q);
    expect(outcome.validIndices).toEqual([1]);
    expect(outcome.verdict).toBe('VALID');
    const html = renderToString(
      React.createElement(MathText, { text: q.stem, block: true }),
    );
    expect(html).toContain('math-block');
    const text = stripTags(html);
    expect(text.indexOf('□')).toBeGreaterThanOrEqual(0);
    expect(text.indexOf('□')).toBeLessThan(text.indexOf('+'));
    expect(text.indexOf('+')).toBeLessThan(text.indexOf('127'));
    expect(text.indexOf('127')).toBeLessThan(text.indexOf('='));
    expect(text.indexOf('=')).toBeLessThan(text.indexOf('198'));
  });

  it('expression stems render as their own LTR math block', () => {
    const quiz = quizById.get('exam-a-1');
    const q48 = getQuizQuestions(quiz!)[47];
    const html = renderToString(
      React.createElement(QuestionCard, {
        question: q48 as never,
        number: 48,
        selected: undefined,
        onSelect: () => undefined,
      }),
    );
    expect(html).toContain('math-block');
    expect(html).toContain('dir="ltr"');
  });
});

describe('LTR math runs inside RTL Hebrew text', () => {
  it('keeps formulas left-to-right inside Hebrew sentences', () => {
    expect(runs('נתון: x + y = 58 וגם x − y = 14. מה הערך של x?')).toBe(
      'נתון: [x + y = 58] וגם [x − y = 14]. מה הערך של [x]?',
    );
    expect(runs('כמה זה 120 ÷ 8?')).toBe('כמה זה [120 ÷ 8]?');
    expect(runs('כמה זה 537 + 891?')).toBe('כמה זה [537 + 891]?');
  });

  it('leaves pure Hebrew text untouched', () => {
    expect(runs('איזו צורה חסרה במשבצת המסומנת?')).toBe('איזו צורה חסרה במשבצת המסומנת?');
    expect(runs('')).toBe('');
  });

  it('question 1 of exam-g79-1 renders its equation in an LTR span', () => {
    const quiz = quizById.get('exam-g79-1');
    expect(quiz).toBeTruthy();
    const q = getQuizQuestions(quiz!)[0] as Question;
    const html = renderToString(
      React.createElement(QuestionCard, {
        question: q,
        number: 1,
        selected: undefined,
        onSelect: () => undefined,
      }),
    );
    expect(html).toContain('dir="ltr"');
    expect(html).toContain('class="math-run"');
  });
});
