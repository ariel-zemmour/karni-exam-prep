// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import ExamsListPage from '../src/pages/ExamsListPage';
import ReviewListPage from '../src/pages/ReviewListPage';
import GamesHubPage from '../src/pages/GamesHubPage';
import VideosListPage from '../src/pages/VideosListPage';
import { setSiteTrack } from '../src/lib/storage';
import { he } from '../src/i18n/he';
import { quizzes } from '../src/data/content';
import { videos } from '../src/data/videos';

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
  setSiteTrack('lev');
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

// §62 supersedes §61: the Gifted pages show real content now, and the
// placeholder text (including any "בקרוב") must not appear anywhere.
function expectRealGiftedPage(title: string) {
  const text = container.textContent ?? '';
  expect(container.querySelector('h1')?.textContent).toBe(title);
  expect(text).not.toContain('התוכן יתווסף בקרוב');
  expect(text).not.toContain('בקרוב');
  expect(container.querySelectorAll('.empty-state').length).toBe(0);
}

describe('§62 Gifted pages show real content (supersedes §61 empty states)', () => {
  it('מבחנים: gifted exams with provisional labels', () => {
    renderEl(React.createElement(ExamsListPage));
    expectRealGiftedPage(he.exams.title);
    expect(container.querySelectorAll('.quiz-card').length).toBe(
      quizzes.filter((q) => q.kind === 'exam' && q.contentTrack === 'gifted').length,
    );
  });

  it('דפי חזרה: gifted sheets with filters', () => {
    renderEl(React.createElement(ReviewListPage));
    expectRealGiftedPage(he.review.title);
    expect(container.querySelector('.filters')).toBeTruthy();
    expect(container.querySelectorAll('.quiz-card').length).toBeGreaterThanOrEqual(15);
  });

  it('משחקים: level map visible', () => {
    renderEl(React.createElement(GamesHubPage));
    expectRealGiftedPage(he.games.title);
    expect(container.querySelector('.level-map')).toBeTruthy();
  });

  it('סרטונים: gifted presenter videos with filters and search', () => {
    renderEl(React.createElement(VideosListPage));
    expectRealGiftedPage(he.videos.title);
    expect(container.querySelector('.filters')).toBeTruthy();
    expect(container.querySelectorAll('.video-card').length).toBe(
      videos.filter((v) => v.contentTrack === 'gifted').length,
    );
  });
});
