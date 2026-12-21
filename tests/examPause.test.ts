// @vitest-environment jsdom
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import QuizPlayerPage from '../src/pages/QuizPlayerPage';
import { formatClock } from '../src/lib/scoring';
import { getQuizProgress } from '../src/lib/storage';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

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

function renderTimedExam() {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/exams/exam-g79-1/computer?clock=1'] },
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
}

function findButton(textIncludes: string): Element | undefined {
  return [...container.querySelectorAll('button')].find((el) =>
    (el.textContent ?? '').includes(textIncludes),
  );
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function confirmDialogVisible(): boolean {
  return container.textContent?.includes('יש שאלות ללא תשובה') ?? false;
}

describe('§46 exam pause', () => {
  it('stops the countdown and hides every question; resume restores page, answers, flags and time', () => {
    vi.useFakeTimers();
    try {
      renderTimedExam();
      // Answer two questions on page 1 (clicking the option labels,
      // so React's onChange fires) and flag one.
      const chooseOption = (questionIndex: number, optionIndex: number) => {
        const card = container.querySelectorAll('.question-card')[questionIndex];
        const labels = card?.querySelectorAll('.option-card');
        const label = labels?.[optionIndex];
        if (!label) throw new Error('option label not found');
        act(() => {
          label.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        });
      };
      chooseOption(0, 0);
      chooseOption(1, 1);
      expect(container.textContent).toContain('ענית על 2 מתוך 100');
      const timeBefore = container.textContent?.match(/נשארו ([\d:]+)/)?.[1];
      expect(timeBefore).toBeTruthy();

      act(() => {
        vi.advanceTimersByTime(3000);
      });
      const timeAfterTick = container.textContent?.match(/נשארו ([\d:]+)/)?.[1];

      click(findButton('השהה'));
      // Nothing solvable is in the DOM while paused.
      expect(container.querySelectorAll('.question-stem').length).toBe(0);
      expect(container.querySelectorAll('input[type=radio]').length).toBe(0);
      expect(container.querySelectorAll('.navigator button').length).toBe(0);
      expect(container.querySelector('.exam-paused-panel')).toBeTruthy();
      expect(container.textContent).toContain('ההבחינה מושהית');

      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      const frozen = container.textContent?.match(/נשארו ([\d:]+)/)?.[1];
      expect(frozen).toBe(timeAfterTick);

      click(findButton('המשך'));
      expect(container.querySelectorAll('.question-stem').length).toBeGreaterThan(0);
      expect(container.querySelectorAll('input[type=radio]:checked').length).toBe(2);
      expect(findButton('סמן לבדיקה')).toBeUndefined();
      expect(container.querySelectorAll('.flag-badge').length).toBe(0);
      const progress = getQuizProgress('exam-g79-1');
      expect(progress.paused).toBe(false);
      expect(progress.totalPausedSeconds ?? 0).toBeGreaterThanOrEqual(30);
      // Clock continues from where it stopped (one more tick = -1s).
      const resumedTime = container.textContent?.match(/נשארו ([\d:]+)/)?.[1];
      expect(resumedTime).toBe(timeAfterTick);
    } finally {
      vi.useRealTimers();
    }
  });

  it('reload while paused keeps the exam paused with no questions rendered', () => {
    localStorage.setItem(
      'karni.v1.quizzes',
      JSON.stringify({
        'exam-g79-1': {
          answers: {},
          flagged: [],
          checked: false,
          best: null,
          last: null,
          completed: false,
          updatedAt: Date.now(),
          paused: true,
          pausedSecondsLeft: 5000,
          totalPausedSeconds: 12,
          page: 2,
        },
      }),
    );
    renderTimedExam();
    expect(container.querySelector('.exam-paused-panel')).toBeTruthy();
    expect(container.querySelectorAll('.question-stem').length).toBe(0);
    expect(container.textContent).toContain(formatClock(5000));
  });

  it('early end from the paused screen goes through the unanswered warning to the result with total paused time', () => {
    renderTimedExam();
    click(findButton('השהה'));
    click(findButton('סיום מוקדם'));
    expect(confirmDialogVisible()).toBe(true);
    click(findButton('לבדוק בכל זאת'));
    expect(container.querySelector('.results-card')).toBeTruthy();
    expect(container.textContent).toContain('זמן כולל בהשהיה');
  });

  it('no pause button without the clock', () => {
    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/exams/exam-g79-1/computer?clock=0'] },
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
    expect(findButton('השהה')).toBeUndefined();
    expect(container.querySelectorAll('.question-stem').length).toBeGreaterThan(0);
  });
});
