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
