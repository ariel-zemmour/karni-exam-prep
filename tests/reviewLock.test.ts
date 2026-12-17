// @vitest-environment jsdom
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import QuizPlayerPage from '../src/pages/QuizPlayerPage';
import ReviewListPage from '../src/pages/ReviewListPage';
import { getQuiz } from '../src/data/content';
import { getQuizProgress, recordQuizResult } from '../src/lib/storage';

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

function renderQuiz(path: string) {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: [path] },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: '/review/:id/computer',
            element: React.createElement(QuizPlayerPage),
          }),
          React.createElement(Route, {
            path: '/exams/:id/computer',
            element: React.createElement(QuizPlayerPage),
          }),
        ),
      ),
    );
  });
}

function click(el: Element | undefined) {
  if (!el) throw new Error('element to click not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function findButton(textIncludes: string): Element | undefined {
  return [...container.querySelectorAll('button, a')].find((el) =>
    (el.textContent ?? '').includes(textIncludes),
  );
}

function radios(): HTMLInputElement[] {
  return [...container.querySelectorAll<HTMLInputElement>('input[type=radio]')];
}

describe('§35 review sheet locks after check (no retry)', () => {
  it('review: after בדיקה options are disabled, extra clicks change nothing, no retry buttons, reopen stays locked', () => {
    renderQuiz('/review/sheet-combined-1/computer');
    const first = radios()[0];
    expect(first).toBeTruthy();
    click(first);

    click(findButton('בדיקה'));
    // Unanswered modal → check anyway.
    click(findButton('בכל זאת'));

    const text = container.textContent ?? '';
    expect(text).toContain('תוצאות');
    expect(text).not.toContain('נסה שוב');
    expect(text).not.toContain('תרגול רק את הטעויות');
    expect(radios().length).toBeGreaterThan(0);
    expect(radios().every((r) => r.disabled)).toBe(true);

    const storedBefore = { ...getQuizProgress('sheet-combined-1').answers };
    expect(Object.keys(storedBefore).length).toBeGreaterThan(0);
    click(radios()[1]);
    click(radios()[2]);
    expect(getQuizProgress('sheet-combined-1').answers).toEqual(storedBefore);

    // Reopen (fresh mount): still locked in review mode.
    act(() => root.unmount());
    container.innerHTML = '';
    root = createRoot(container);
    renderQuiz('/review/sheet-combined-1/computer');
    expect(container.textContent ?? '').toContain('תוצאות');
    expect(radios().every((r) => r.disabled)).toBe(true);
    expect(getQuizProgress('sheet-combined-1').answers).toEqual(storedBefore);
  });

  it('exam: result actions keep נסה שוב (exams unchanged)', () => {
    renderQuiz('/exams/exam-a-1/computer');
    click(radios()[0]);
    // Walk to the last page (10 questions per page, 100 total).
    for (let i = 0; i < 9; i += 1) {
      click(findButton('העמוד הבא'));
    }
    const checkButton = [...container.querySelectorAll('button')].find(
      (b) =>
        (b.textContent ?? '').trim().endsWith('בדיקה') &&
        !(b.textContent ?? '').includes('סמן'),
    );
    click(checkButton);
    click(findButton('בכל זאת'));
    expect(container.textContent ?? '').toContain('נסה שוב');
  });
});

describe('§35 completed sheet card', () => {
  it('shows הושלם + best score and no new-attempt start button for that sheet', () => {
    recordQuizResult('sheet-combined-1', 80);
    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(ReviewListPage),
        ),
      );
    });
    const title = getQuiz('sheet-combined-1')?.title ?? '';
    const card = [...container.querySelectorAll('.quiz-card')].find((el) =>
      (el.textContent ?? '').includes(title),
    );
    expect(card).toBeTruthy();
    const cardText = card?.textContent ?? '';
    expect(cardText).toContain('הושלם');
    expect(cardText).toContain('80%');
    expect(cardText).not.toContain('פתרון במחשב');
    expect(cardText).toContain('צפייה בבדיקה');
  });
});
