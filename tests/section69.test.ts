// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import GamesHubPage from '../src/pages/GamesHubPage';
import { recordGameLevel, setSiteTrack } from '../src/lib/storage';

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

function renderHub() {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(GamesHubPage),
      ),
    );
  });
}

describe('§69 bear guide bubble', () => {
  it('fresh profile: welcome bubble, no "השלב הנוכחי שלכם:" prefix', () => {
    setSiteTrack('general');
    renderHub();
    const bubble = container.querySelector('.bear-guide-bubble');
    expect(bubble?.textContent).toBe('מוכנים לאתגר? לחצו על שלב 1 והתחילו לשחק!');
    expect(container.textContent).not.toContain('השלב הנוכחי שלכם:');
  });

  it('after completing level 1 the bubble greets the next level by number', () => {
    setSiteTrack('general');
    recordGameLevel('mathRace', 1, 1, 60);
    renderHub();
    const bubble = container.querySelector('.bear-guide-bubble');
    expect(bubble?.textContent).toContain('כל הכבוד!');
    expect(bubble?.textContent).toContain('שלב 2');
    expect(bubble?.textContent).not.toContain('המרוץ הזה מזיזים');
  });
});

describe('§69.3 per-track topic tags', () => {
  it('Karni view: level 1 shows "חשבון"', () => {
    setSiteTrack('general');
    renderHub();
    const firstTag = container.querySelector('.level-stop .level-topic-tag');
    expect(firstTag?.textContent).toBe('חשבון');
  });

  it('Gifted view: level 1 shows "חשיבה כמותית" and no node shows "חשבון"', () => {
    setSiteTrack('lev');
    renderHub();
    const firstTag = container.querySelector('.level-stop .level-topic-tag');
    expect(firstTag?.textContent).toBe('חשיבה כמותית');
    for (const tag of container.querySelectorAll('.level-topic-tag')) {
      expect(tag.textContent).not.toBe('חשבון');
    }
    // Gifted-specific labels appear.
    const tags = [...container.querySelectorAll('.level-topic-tag')].map((t) => t.textContent);
    expect(tags).toContain('אנלוגיות');
    expect(tags).toContain('חשיבה צורנית');
    expect(tags).toContain('חשיבה מילולית');
  });
});
