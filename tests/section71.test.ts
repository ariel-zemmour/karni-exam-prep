// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import GamesHubPage from '../src/pages/GamesHubPage';
import RaceGame from '../src/games/RaceGame';
import GenericGame from '../src/games/GenericGame';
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

function renderEl(el: React.ReactElement) {
  act(() => {
    root.render(React.createElement(MemoryRouter, null, el));
  });
}

function click(el: Element | undefined) {
  if (!el) throw new Error('element not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

describe('§71.2 adventure map hub', () => {
  it('renders the SVG path, bear at current node, quick-play bar and start button', () => {
    setSiteTrack('general');
    renderEl(React.createElement(GamesHubPage));
    expect(container.querySelector('.adventure-map-svg')).toBeTruthy();
    expect(container.textContent).toContain('בחירה חופשית');
    expect(container.querySelector('.bear-guide-bubble')).toBeTruthy();
    expect(container.textContent).toContain('התחל שלב');
    expect(container.querySelectorAll('.level-stop').length).toBeGreaterThan(0);
  });
});

describe('§71.4 race progress advances on correct answers', () => {
  it('answering correctly raises data-progress-percent', () => {
    const questions = buildGameQuestions('mathRace', 1, 71, false);
    const correct = questions[0]!.correctIndex;
    renderEl(
      React.createElement(RaceGame, {
        questions,
        difficulty: 1,
        paused: false,
        onEnd: () => undefined,
      }),
    );
    const stage = container.querySelector('[data-game-stage="race"]');
    expect(stage).toBeTruthy();
    expect(stage?.getAttribute('data-progress-percent')).toBe('0');
    const option = container.querySelectorAll('.game-option')[correct];
    click(option);
    const after = container.querySelector('[data-game-stage="race"]');
    const pct = Number(after?.getAttribute('data-progress-percent') ?? '0');
    expect(pct).toBeGreaterThan(0);
    // Immediate feedback mark, no "הבא" button.
    expect(container.textContent).toContain('✓');
    expect(container.textContent).not.toContain('הבא');
  });
});

describe('§71.4 ladder rung advances on correct answers', () => {
  it('answering correctly increments data-rung-index', () => {
    const questions = buildGameQuestions('ladder', 1, 71, false);
    const correct = questions[0]!.correctIndex;
    renderEl(
      React.createElement(GenericGame, {
        questions,
        ladder: true,
        paused: false,
        onEnd: () => undefined,
      }),
    );
    const stage = container.querySelector('[data-game-stage="ladder"]');
    expect(stage).toBeTruthy();
    expect(stage?.getAttribute('data-rung-index')).toBe('0');
    click(container.querySelectorAll('.game-option')[correct]);
    const after = container.querySelector('[data-game-stage="ladder"]');
    expect(after?.getAttribute('data-rung-index')).toBe('1');
  });

  it('factory/scanner/bubbles/bridge stages render for their mechanics', () => {
    const cases = [
      ['series', 'factory', 'series-tap'],
      ['shapes', 'scanner', 'timed-shape-match'],
      ['oddOne', 'bubbles', 'odd-one-out'],
      ['analogies', 'bridge', 'analogy-fill'],
    ] as const;
    for (const [gameId, stage, marker] of cases) {
      const questions = buildGameQuestions(gameId, 1, 71, false);
      act(() => root.unmount());
      root = createRoot(container);
      renderEl(
        React.createElement(GenericGame, {
          questions,
          stage,
          paused: false,
          onEnd: () => undefined,
        }),
      );
      expect(container.querySelector(`[data-game-stage="${marker}"]`)).toBeTruthy();
    }
  });
});
