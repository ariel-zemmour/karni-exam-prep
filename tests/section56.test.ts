// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import ExamsListPage from '../src/pages/ExamsListPage';
import ReviewListPage from '../src/pages/ReviewListPage';
import VideosListPage from '../src/pages/VideosListPage';
import GamesHubPage from '../src/pages/GamesHubPage';
import HomePage from '../src/pages/HomePage';
import { passageById, questionById, questions, quizzes } from '../src/data/content';
import { videos } from '../src/data/videos';
import { getSiteTrack, setSiteTrack } from '../src/lib/storage';
import { currentContentSet, isGiftedView, quizBelongsToView } from '../src/lib/siteTrack';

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

describe('§56.1/§56.4 two separate content sets', () => {
  it('every quiz, question and video carries track karni|gifted, and no item mixes sets', () => {
    for (const q of quizzes) {
      expect(['karni', 'gifted']).toContain(q.contentTrack);
      for (const qid of q.questionIds) {
        expect(questionById.get(qid)?.contentTrack).toBe(q.contentTrack);
      }
    }
    for (const q of questions) {
      expect(['karni', 'gifted']).toContain(q.contentTrack);
    }
    for (const v of videos) {
      expect(['karni', 'gifted']).toContain(v.contentTrack);
    }
  });

  it('no question stem and no id appears in both sets', () => {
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

  // §62 supersedes §56.5: the Gifted set now has real content.
  it('the Gifted set has items (superseded by §62)', () => {
    expect(quizzes.filter((q) => q.contentTrack === 'gifted').length).toBeGreaterThan(0);
    expect(questions.filter((q) => q.contentTrack === 'gifted').length).toBeGreaterThan(0);
    expect(videos.filter((v) => v.contentTrack === 'gifted').length).toBeGreaterThanOrEqual(6);
    void passageById;
  });
});

describe('§56.3 view filtering', () => {
  it('a Karni item does not appear in the Gifted view library', () => {
    setSiteTrack('lev');
    expect(isGiftedView()).toBe(true);
    expect(currentContentSet()).toBe('gifted');
    const karniExam = quizzes.find((q) => q.contentTrack === 'karni')!;
    expect(quizBelongsToView(karniExam, 'gifted')).toBe(false);
    renderEl(React.createElement(ExamsListPage));
    expect(container.querySelectorAll('.quiz-card').length).toBe(
      quizzes.filter((q) => q.kind === 'exam' && q.contentTrack === 'gifted').length,
    );
    expect(container.textContent).not.toContain(karniExam.title);
    expect(container.textContent).not.toContain('התוכן יתווסף בקרוב');
  });

  it('a Gifted item does not appear in the Karni view library', () => {
    setSiteTrack('general');
    const hiddenTitle = quizzes.find((q) => q.contentTrack === 'karni')!.title;
    const giftedTitle = quizzes.find((q) => q.contentTrack === 'gifted')!.title;
    renderEl(React.createElement(ExamsListPage));
    expect(container.textContent).toContain(hiddenTitle);
    expect(container.textContent).not.toContain(giftedTitle);
    expect(quizzes.filter((q) => quizBelongsToView(q, 'karni')).length).toBe(
      quizzes.filter((q) => q.contentTrack === 'karni').length,
    );
  });

  it('Gifted games page shows the level map (real content, §62)', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(GamesHubPage));
    expect(container.querySelectorAll('.level-stop').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.empty-state').length).toBe(0);
    expect(container.textContent).not.toContain('התוכן יתווסף בקרוב');
  });

  it('Gifted videos page shows gifted videos and no Karni video card', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(VideosListPage));
    expect(container.querySelectorAll('.video-card').length).toBe(
      videos.filter((v) => v.contentTrack === 'gifted').length,
    );
    expect(container.textContent).not.toContain('התוכן יתווסף בקרוב');
  });

  it('Gifted review page shows gifted sheets without Karni sheets', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(ReviewListPage));
    expect(container.querySelectorAll('.quiz-card').length).toBeGreaterThanOrEqual(15);
    expect(container.textContent).not.toContain('התוכן יתווסף בקרוב');
  });

  it('home Gifted view shows box + process, and switching back restores the Karni home', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(HomePage));
    expect(container.querySelector('.track-switch-box')?.textContent).toContain(
      'אתם מתכוננים למבחן קרני? לחצו כאן',
    );
    expect(container.querySelector('.process-section')).toBeTruthy();
    expect(container.textContent).not.toContain('התוכן יתווסף בקרוב');
    const btn = [...container.querySelectorAll('.track-switch-box button')][0];
    click(btn);
    expect(getSiteTrack()).toBe('general');
    expect(container.querySelector('.process-section')).toBeNull();
  });
});
