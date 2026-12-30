// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import GamesHubPage from '../src/pages/GamesHubPage';
import { giftedLevels, karniLevels } from '../src/content/games/levels';
import { buildGameQuestions } from '../src/games/questions';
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

describe('§70.2 separate maps', () => {
  it('karniLevels and giftedLevels share no id or title, alternation holds in each', () => {
    const karniIds = new Set(karniLevels.map((l) => l.id));
    const karniTitles = new Set(karniLevels.map((l) => l.title));
    for (const l of giftedLevels) {
      expect(karniIds.has(l.id)).toBe(false);
      expect(karniTitles.has(l.title)).toBe(false);
    }
    for (const levels of [karniLevels, giftedLevels]) {
      expect(levels.length).toBe(24);
      for (let i = 1; i < levels.length; i += 1) {
        expect(levels[i]!.gameId).not.toBe(levels[i - 1]!.gameId);
      }
    }
    expect(karniLevels.map((l) => l.title)).toContain('חשיבה מכנית: מנופים וכלים');
    expect(giftedLevels.map((l) => l.title)).toContain('מירוץ הפעולה המוגדרת');
    expect(giftedLevels.map((l) => l.title)).toContain('סולם ההיגיון והטענות');
  });

  it('question pools are disjoint between tracks (0% stem overlap)', () => {
    // §68: neutral figural stems repeat by design across sets; the
    // pool identity is stem + options (figures differ), so compare that.
    const keyOf = (q: unknown): string => JSON.stringify(q);
    const karniStems = new Set<string>();
    for (const l of karniLevels.slice(0, 8)) {
      for (const q of buildGameQuestions(l.gameId, l.difficulty, 42, false)) {
        karniStems.add(keyOf(q));
      }
    }
    let overlap = 0;
    let total = 0;
    for (const l of giftedLevels.slice(0, 8)) {
      for (const q of buildGameQuestions(l.gameId, l.difficulty, 42, true)) {
        total += 1;
        if (karniStems.has(keyOf(q))) overlap += 1;
      }
    }
    expect(total).toBeGreaterThan(0);
    expect(overlap / total).toBe(0);
  });
});

describe('§70 hub rendering per track', () => {
  it('Karni view shows Karni titles only', () => {
    setSiteTrack('general');
    renderHub();
    const text = container.textContent ?? '';
    expect(text).toContain('מירוץ החשבון והמשוואות');
    expect(text).toContain('חשיבה מכנית: מנופים וכלים');
    expect(text).not.toContain('מירוץ הפעולה המוגדרת');
    expect(container.querySelectorAll('.level-stop').length).toBe(karniLevels.length);
  });

  it('Gifted view shows Gifted titles only, with Gifted tags', () => {
    setSiteTrack('lev');
    renderHub();
    const text = container.textContent ?? '';
    expect(text).toContain('מירוץ הפעולה המוגדרת');
    expect(text).toContain('סולם ההיגיון והטענות');
    expect(text).not.toContain('מירוץ החשבון והמשוואות');
    expect(text).not.toContain('חשבון ומשוואות');
    expect(container.querySelectorAll('.level-stop').length).toBe(giftedLevels.length);
  });
});
