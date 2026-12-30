// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import ReviewListPage from '../src/pages/ReviewListPage';
import QuizPlayerPage from '../src/pages/QuizPlayerPage';
import { getQuizQuestions, passageById, questionById, quizzes } from '../src/data/content';
import { videos } from '../src/data/videos';
import { auditQuestion } from '../src/lib/audit';
import { domainOfTopic } from '../src/lib/domains';
import { setSiteTrack } from '../src/lib/storage';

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

function renderEl(el: React.ReactElement) {
  act(() => {
    root.render(React.createElement(MemoryRouter, null, el));
  });
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

describe('§65 mixed gifted sheets', () => {
  it('every gifted sheet has exactly 20 questions across at least 3 domains, all solver-valid', () => {
    const sheets = quizzes.filter((q) => q.contentTrack === 'gifted' && q.kind === 'review');
    expect(sheets.length).toBeGreaterThanOrEqual(15);
    for (const sheet of sheets) {
      expect(sheet.questionIds.length).toBe(20);
      // §66.1: clean title without the suffix (badge stays on card).
      expect(sheet.title).not.toContain('תרגול משולב');
      expect(sheet.title).toMatch(/^דף חזרה \d+$/);
      const domains = new Set<string>();
      for (const qid of sheet.questionIds) {
        const q = questionById.get(qid);
        expect(q).toBeTruthy();
        domains.add(domainOfTopic(q!.topicId));
        expect(q!.options.length).toBe(4);
        const outcome = auditQuestion(
          q!,
          q!.passageId ? passageById.get(q!.passageId) : undefined,
        );
        expect(outcome.verdict).toBe('VALID');
      }
      expect(domains.size).toBeGreaterThanOrEqual(3);
    }
  });

  it('no user-facing field contains provisional text', () => {
    for (const quiz of quizzes) {
      expect(quiz.title).not.toContain('זמני');
      expect(quiz.description).not.toContain('זמני');
      expect(quiz.title).not.toContain('ממתין לאישור');
      expect(quiz.description).not.toContain('ממתין לאישור');
    }
    for (const v of videos) {
      expect(v.title).not.toContain('זמני');
      expect(v.description).not.toContain('ממתין לאישור');
    }
  });

  it('review list cards show "20 שאלות משולבות" and no provisional text', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(ReviewListPage));
    const text = container.textContent ?? '';
    expect(text).toContain('20 שאלות משולבות');
    expect(text).not.toContain('זמני');
    expect(text).not.toContain('ממתין לאישור');
    expect(text).not.toContain('בקרוב');
  });

  it('a gifted sheet loads 20 mixed questions and scores out of 20 after בדיקה', () => {
    setSiteTrack('lev');
    const sheet = quizzes.find(
      (q) => q.contentTrack === 'gifted' && q.kind === 'review',
    )!;
    const all = getQuizQuestions(sheet);
    expect(all.length).toBe(20);
    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          { initialEntries: [`/review/${sheet.id}/computer`] },
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: '/review/:id/computer',
              element: React.createElement(QuizPlayerPage),
            }),
          ),
        ),
      );
    });
    const cards = container.querySelectorAll('.question-card');
    expect(cards.length).toBeGreaterThanOrEqual(1);
    expect(cards.length).toBeLessThanOrEqual(20);
    const first = cards[0]!;
    click(first.querySelectorAll('.option-card')[0]);
    const checkButtons = [...container.querySelectorAll('button')].filter((b) =>
      (b.textContent ?? '').includes('בדיקה'),
    );
    expect(checkButtons.length).toBeGreaterThan(0);
    click(checkButtons[checkButtons.length - 1]);
    const confirm = [...container.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('בכל זאת'),
    );
    if (confirm) click(confirm);
    expect(container.querySelector('.results-card')).toBeTruthy();
    expect(container.querySelector('.results-percent')?.textContent ?? '').toContain('%');
    expect(
      container.querySelector('.results-card')?.textContent ?? '',
    ).toContain('20');
  });
});
