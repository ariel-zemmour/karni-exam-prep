// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import QuestionCard from '../src/components/QuestionCard';
import QuizPlayerPage from '../src/pages/QuizPlayerPage';
import { buildStructuredExplanation } from '../src/lib/explanation';
import { getQuizQuestions, questionById, quizById } from '../src/data/content';
import { saveQuizProgress } from '../src/lib/storage';
import type { Question } from '../src/types';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const LETTERS = ['א', 'ב', 'ג', 'ד'] as const;

function syntheticArithmetic(overrides: Partial<Question>): Question {
  return {
    id: 'test-53',
    topicId: 'arithmetic',
    track: 'stage-a',
    difficulty: 2,
    stem: 'כמה זה 41 × 12?',
    options: [{ text: '492' }, { text: '482' }, { text: '502' }, { text: '480' }],
    correctIndex: 0,
    explanation: '41 פעמים 12 שווה 492.',
    ...overrides,
  };
}

describe('§53.2 explanation text names the key and only existing options', () => {
  it('question 3 pattern: names א (492) as correct and no other letter as correct', () => {
    const q = syntheticArithmetic({});
    const structured = buildStructuredExplanation(q);
    expect(structured.conclusion).toBe('התשובה הנכונה היא א: 492.');
    const claimed = structured.conclusion.match(/התשובה הנכונה היא ([אבגד])/);
    expect(claimed?.[1]).toBe('א');
    for (const wrong of ['ב (482)', 'ג (502)', 'ד (480)']) {
      expect(structured.eliminate).toContain(`${wrong} לא מתאימה`);
    }
  });

  it('bank q-84 (41 × 12) explanation matches its stored key א (492)', () => {
    const q84 = questionById.get('q-84');
    expect(q84).toBeTruthy();
    const letter = LETTERS[q84!.correctIndex];
    const correctText = q84!.options[q84!.correctIndex]?.text;
    const structured = buildStructuredExplanation(q84!);
    expect(structured.conclusion).toContain(
      `התשובה הנכונה היא ${letter}: ${correctText}`,
    );
  });

  it('question 4 pattern: names ב (10) correct and א (11), ג (9) wrong with values', () => {
    const q = syntheticArithmetic({
      id: 'test-53-q4',
      stem: 'מהי התוצאה של 3 + 7?',
      options: [{ text: '11' }, { text: '10' }, { text: '9' }, { text: '8' }],
      correctIndex: 1,
      explanation: '3 ועוד 7 שווה 10.',
    });
    const structured = buildStructuredExplanation(q);
    expect(structured.conclusion).toBe('התשובה הנכונה היא ב: 10.');
    expect(structured.eliminate).toContain('א (11) לא מתאימה');
    expect(structured.eliminate).toContain('ג (9) לא מתאימה');
    expect(structured.eliminate).toContain('ד (8) לא מתאימה');
    expect(structured.eliminate).not.toContain('ב (10) לא מתאימה');
  });
});

// ---- DOM placement + only=1 view -------------------------------------------

let container: HTMLDivElement;
let root: Root;

function installStorageStub() {
  const store = new Map<string, string>();
  const stub = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: stub,
    configurable: true,
  });
}

beforeEach(() => {
  installStorageStub();
  window.scrollTo = vi.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function click(el: Element | undefined) {
  if (!el) throw new Error('element not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

describe('§53.2/§53.3 placement and only=1 view', () => {
  it('each explanation sits inside its own question card, never the neighbour’s', () => {
    const qA = syntheticArithmetic({ id: 'test-53-a' });
    const qB = syntheticArithmetic({
      id: 'test-53-b',
      stem: 'מהי התוצאה של 3 + 7?',
      options: [{ text: '11' }, { text: '10' }, { text: '9' }, { text: '8' }],
      correctIndex: 1,
      explanation: '3 ועוד 7 שווה 10.',
    });
    act(() => {
      root.render(
        React.createElement(
          React.Fragment,
          null,
          React.createElement(QuestionCard, {
            question: qA,
            number: 3,
            selected: 0,
            onSelect: () => undefined,
            locked: true,
          }),
          React.createElement(QuestionCard, {
            question: qB,
            number: 4,
            selected: 1,
            onSelect: () => undefined,
            locked: true,
          }),
        ),
      );
    });
    const cards = container.querySelectorAll('.question-card');
    expect(cards.length).toBe(2);
    const feedbackA = cards[0]?.querySelector('.feedback-box')?.textContent ?? '';
    const feedbackB = cards[1]?.querySelector('.feedback-box')?.textContent ?? '';
    expect(feedbackA).toContain('התשובה הנכונה היא א: 492');
    expect(feedbackA).not.toContain('התשובה הנכונה היא ב: 10');
    expect(feedbackB).toContain('התשובה הנכונה היא ב: 10');
    expect(feedbackB).not.toContain('התשובה הנכונה היא א: 492');
  });

  it('only=1 view of a single-mistake exam-a-1 shows only that question, its explanation and its video button', () => {
    const quiz = quizById.get('exam-a-1');
    const all = getQuizQuestions(quiz!);
    const target = all[3] as Question;
    const answers: Record<string, number> = {};
    for (const q of all) answers[q.id] = q.correctIndex;
    answers[target.id] = (target.correctIndex + 1) % 4;
    saveQuizProgress('exam-a-1', { answers, checked: false });

    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/exams/exam-a-1/computer?only=1'] },
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: '/exams/:id/computer',
              element: React.createElement(QuizPlayerPage),
            }),
          ),
        ),
      );
    });

    const cards = container.querySelectorAll('.question-card');
    expect(cards.length).toBe(1);
    expect(cards[0]?.querySelector('input[type=radio]')?.getAttribute('name')).toBe(
      target.id,
    );

    // Answer it correctly, then בדיקה shows its own explanation.
    const optionLabels = cards[0]?.querySelectorAll('.option-card');
    click(optionLabels?.[target.correctIndex]);
    const checkButtons = [...container.querySelectorAll('button')].filter((b) =>
      (b.textContent ?? '').includes('בדיקה'),
    );
    click(checkButtons[checkButtons.length - 1]);

    const feedback = cards[0]?.querySelector('.feedback-box');
    expect(feedback).toBeTruthy();
    const letter = LETTERS[target.correctIndex];
    const correctText = target.options[target.correctIndex]?.text ?? '';
    expect(feedback?.textContent ?? '').toContain(
      `התשובה הנכונה היא ${letter}: ${correctText}`,
    );

    // The animated-explanation button belongs to this card and opens here.
    const videoButton = [...(cards[0]?.querySelectorAll('button') ?? [])].find((b) =>
      (b.textContent ?? '').includes('הסבר מונפש'),
    );
    expect(videoButton).toBeTruthy();
    click(videoButton);
    expect(cards[0]?.querySelector('.step-player')).toBeTruthy();
  });
});
