// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import ExamsListPage from '../src/pages/ExamsListPage';
import ReviewListPage from '../src/pages/ReviewListPage';
import VideosListPage from '../src/pages/VideosListPage';
import GamesHubPage from '../src/pages/GamesHubPage';
import QuizPlayerPage from '../src/pages/QuizPlayerPage';
import { passageById, questionById, questions, quizzes } from '../src/data/content';
import { videos } from '../src/data/videos';
import { auditQuestion } from '../src/lib/audit';
import { setSiteTrack } from '../src/lib/storage';
import { quizBelongsToView } from '../src/lib/siteTrack';
import { GIFTED_PROVISIONAL_LABEL } from '../src/config/gifted';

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

describe('§62.3 minimum Gifted content', () => {
  it('3 exams of 100, at least 15 sheets, 6 presenter videos', () => {
    const gifted = quizzes.filter((q) => q.contentTrack === 'gifted');
    const exams = gifted.filter((q) => q.kind === 'exam');
    // §66.2 raised the Gifted exam count from 3 to 10.
    expect(exams.length).toBeGreaterThanOrEqual(10);
    expect(exams.map((e) => e.title)).toContain('מבחן מחוננים 10');
    for (const e of exams) expect(e.questionIds.length).toBe(100);
    expect(gifted.filter((q) => q.kind === 'review').length).toBeGreaterThanOrEqual(15);
    const gv = videos.filter((v) => v.contentTrack === 'gifted');
    expect(gv.length).toBeGreaterThanOrEqual(6);
    for (const v of gv) {
      expect(v.format).toBe('presenter');
      expect(v.scenes.some((s) => s.kind === 'thinkPause')).toBe(true);
    }
  });

  it('every gifted item is solver-valid with 4 options and labeled chapter', () => {
    const giftedQs = questions.filter((q) => q.contentTrack === 'gifted');
    expect(giftedQs.length).toBeGreaterThan(0);
    for (const q of giftedQs) {
      expect(q.options.length).toBe(4);
      expect(q.chapterId).toBeTruthy();
      const outcome = auditQuestion(
        q,
        q.passageId ? passageById.get(q.passageId) : undefined,
      );
      expect(outcome.verdict).toBe('VALID');
      expect(outcome.validIndices).toEqual([q.correctIndex]);
    }
    expect(GIFTED_PROVISIONAL_LABEL).toBe('זמני, ממתין לאישור מהמכון'); // internal only (§65)
    void questionById;
  });

  it('no gifted stem or id collides with the Karni set', () => {
    const karniStems = new Set(
      questions.filter((q) => q.contentTrack === 'karni').map((q) => q.stem),
    );
    const karniIds = new Set(
      questions.filter((q) => q.contentTrack === 'karni').map((q) => q.id),
    );
    for (const q of questions.filter((x) => x.contentTrack === 'gifted')) {
      expect(karniStems.has(q.stem)).toBe(false);
      expect(karniIds.has(q.id)).toBe(false);
    }
  });
});

describe('§62.1 Gifted view shows real content, no placeholder', () => {
  it('exams page shows gifted exams with provisional labels and no Karni title', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(ExamsListPage));
    const text = container.textContent ?? '';
    expect(text).toContain('מבחן מחוננים 1');
    // §65: provisional text must never appear in the UI.
    expect(text).not.toContain(GIFTED_PROVISIONAL_LABEL);
    expect(text).not.toContain('זמני');
    expect(text).not.toContain('התוכן יתווסף בקרוב');
    expect(text).not.toContain('בקרוב');
    const karniExam = quizzes.find(
      (q) => q.contentTrack === 'karni' && q.kind === 'exam',
    )!;
    expect(text).not.toContain(karniExam.title);
    // §66.2: 10 gifted exams now.
    expect(container.querySelectorAll('.quiz-card').length).toBe(
      quizzes.filter((q) => q.contentTrack === 'gifted' && q.kind === 'exam').length,
    );
  });

  it('review page shows gifted sheets and no Karni sheet', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(ReviewListPage));
    const text = container.textContent ?? '';
    expect(text).not.toContain('התוכן יתווסף בקרוב');
    expect(container.querySelectorAll('.quiz-card').length).toBeGreaterThanOrEqual(15);
    // §65: gifted sheets share the clean "דף חזרה N — תרגול משולב"
    // title shape with Karni sheets, so title text alone cannot
    // distinguish them; assert the gifted count label instead.
    expect(text).toContain('20 שאלות משולבות');
    expect(container.querySelectorAll('.chapter-provisional-label').length).toBe(0);
  });

  it('videos page shows gifted presenter videos only', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(VideosListPage));
    const text = container.textContent ?? '';
    expect(text).not.toContain('התוכן יתווסף בקרוב');
    const cards = container.querySelectorAll('.video-card');
    expect(cards.length).toBe(videos.filter((v) => v.contentTrack === 'gifted').length);
    const karniVideo = videos.find((v) => v.contentTrack === 'karni')!;
    expect(text).not.toContain(karniVideo.title);
  });

  it('games page shows the level map with no placeholder', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(GamesHubPage));
    const text = container.textContent ?? '';
    expect(text).not.toContain('התוכן יתווסף בקרוב');
    expect(text).not.toContain('בקרוב');
    expect(container.querySelectorAll('.level-stop').length).toBeGreaterThan(0);
  });

  it('Karni view still filters out gifted items', () => {
    setSiteTrack('general');
    const giftedExam = quizzes.find((q) => q.contentTrack === 'gifted')!;
    expect(quizBelongsToView(giftedExam, 'karni')).toBe(false);
    renderEl(React.createElement(ExamsListPage));
    expect(container.textContent ?? '').not.toContain(giftedExam.title);
  });
});

describe('§62.6 answer one gifted question and check', () => {
  it('answering exam-gifted-1 Q1 then בדיקה shows percentage and explanation', () => {
    setSiteTrack('lev');
    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/exams/exam-gifted-1/computer?clock=1'] },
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
    const firstCard = container.querySelector('.question-card');
    expect(firstCard).toBeTruthy();
    const labels = firstCard?.querySelectorAll('.option-card');
    expect(labels?.length).toBeGreaterThan(0);
    click(labels?.[0]);
    // The בדיקה button sits at the end of the exam: jump to Q100 first.
    const nav100 = [...container.querySelectorAll('.navigator button')].find(
      (b) => b.textContent?.trim() === '100',
    );
    click(nav100);
    const allButtons = [...container.querySelectorAll('button')].map((b) =>
      (b.textContent ?? '').trim().slice(0, 30),
    );
    const checkButtons = [...container.querySelectorAll('button')].filter((b) =>
      (b.textContent ?? '').includes('בדיקה'),
    );
    if (checkButtons.length === 0) {
      throw new Error(`no check button; buttons: ${allButtons.join(' | ')}`);
    }
    click(checkButtons[checkButtons.length - 1]);
    const confirm = [...container.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('בכל זאת'),
    );
    if (confirm) click(confirm);
    expect(container.querySelector('.results-card')).toBeTruthy();
    expect(container.querySelector('.results-percent')?.textContent ?? '').toContain('%');
    // Per-question explanations are present in cards after the check.
    const feedbacks = container.querySelectorAll('.feedback-box');
    const joinedFeedback = [...feedbacks].map((f) => f.textContent ?? '').join('\n');
    expect(joinedFeedback).toContain('התשובה הנכונה היא');
  });
});
