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

const FORBIDDEN = ['מלאים', 'חוויית המבחן', 'בכל תחומי המיבחן', 'מסלול שלבים', 'כוכב', 'בכל דף'];

function expectCleanEmptyPage(title: string) {
  const text = container.textContent ?? '';
  expect(container.querySelector('h1')?.textContent).toBe(title);
  expect(text).toContain('התוכן יתווסף בקרוב.');
  for (const word of ['מלאים', 'חוויית המבחן', 'בכל תחומי המבחן', 'מסלול שלבים', 'כוכב', 'בכל דף']) {
    expect(text).not.toContain(word);
  }
  expect(container.querySelectorAll('.empty-state').length).toBe(1);
  void FORBIDDEN;
}

describe('§61 empty Gifted pages claim no non-existent content', () => {
  it('מבחנים: title + empty state only', () => {
    renderEl(React.createElement(ExamsListPage));
    expectCleanEmptyPage(he.exams.title);
  });

  it('דפי חזרה: title + empty state only (no subtitle, filter or count)', () => {
    renderEl(React.createElement(ReviewListPage));
    expectCleanEmptyPage(he.review.title);
    expect(container.querySelector('.filters')).toBeNull();
  });

  it('משחקים: title + empty state only (no level path)', () => {
    renderEl(React.createElement(GamesHubPage));
    expectCleanEmptyPage(he.games.title);
    expect(container.querySelector('.level-map')).toBeNull();
  });

  it('סרטונים: title + empty state only (no filters or search)', () => {
    renderEl(React.createElement(VideosListPage));
    expectCleanEmptyPage(he.videos.title);
    expect(container.querySelector('.filters')).toBeNull();
    expect(container.querySelectorAll('.video-card').length).toBe(0);
  });
});
