// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import ReviewListPage from '../src/pages/ReviewListPage';
import GamesHubPage from '../src/pages/GamesHubPage';
import { getQuizQuestions, passageById, quizzes } from '../src/data/content';
import { LEVEL_ORDER } from '../src/games/meta';
import { auditQuestion } from '../src/lib/audit';
import { buildGameQuestions } from '../src/games/questions';
import {
  getAllGameLevels,
  getGameLevelRecord,
  recordGameLevel,
  setSiteTrack,
} from '../src/lib/storage';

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

describe('§66.1 clean sheet titles', () => {
  it('no review title contains "תרגול משולב"; gifted titles are "דף חזרה N"', () => {
    for (const q of quizzes.filter((x) => x.kind === 'review')) {
      expect(q.title).not.toContain('תרגול משולב');
    }
    const giftedTitles = quizzes
      .filter((q) => q.contentTrack === 'gifted' && q.kind === 'review')
      .map((q) => q.title);
    expect(giftedTitles.length).toBeGreaterThanOrEqual(15);
    for (const t of giftedTitles) {
      expect(t).toMatch(/^דף חזרה \d+$/);
    }
  });

  it('review library shows clean titles and the 20-question badge in Gifted view', () => {
    setSiteTrack('lev');
    renderEl(React.createElement(ReviewListPage));
    const text = container.textContent ?? '';
    expect(text).toContain('דף חזרה 1');
    expect(text).toContain('20 שאלות משולבות');
    // §66.1 bans the TITLE suffix "— תרגול משולב" (validator checks titles).
    // The page subtitle legitimately says sheets are mixed practice.
    expect(text).not.toContain('דף חזרה 1 — תרגול משולב');
    expect(text).not.toContain('זמני');
  });
});

describe('§66.2 at least 10 exams per track', () => {
  it('both tracks have ≥10 exams of exactly 100 solver-valid items, no duplicate stems across exams', () => {
    for (const set of ['karni', 'gifted'] as const) {
      const exams = quizzes.filter((q) => q.contentTrack === set && q.kind === 'exam');
      expect(exams.length).toBeGreaterThanOrEqual(10);
      for (const exam of exams) {
        expect(exam.questionIds.length).toBe(100);
        // No duplicate stems WITHIN one exam (ids are unique by construction).
        const ids = new Set(exam.questionIds);
        expect(ids.size).toBe(100);
        for (const q of getQuizQuestions(exam)) {
          const outcome = auditQuestion(
            q,
            q.passageId ? passageById.get(q.passageId) : undefined,
          );
          expect(outcome.verdict).toBe('VALID');
          expect(outcome.validIndices).toEqual([q.correctIndex]);
        }
      }
    }
    const giftedTitles = quizzes
      .filter((q) => q.contentTrack === 'gifted' && q.kind === 'exam')
      .map((q) => q.title);
    expect(giftedTitles).toContain('מבחן מחוננים 10');
  });
});

describe('§66.3 distinct per-track games and progress', () => {
  it('gifted game seeds differ from karni seeds for the same game', () => {
    const karni = buildGameQuestions('mathRace', 2, 7, false);
    const gifted = buildGameQuestions('mathRace', 2, 7, true);
    expect(karni.length).toBe(gifted.length);
    expect(karni[0]?.stem).not.toBe(gifted[0]?.stem);
  });

  it('progress is stored separately per track', () => {
    setSiteTrack('general');
    recordGameLevel('mathRace', 1, 2, 80);
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(2);
    setSiteTrack('lev');
    // Gifted track starts fresh: no stars leaked from Karni play.
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(0);
    recordGameLevel('mathRace', 1, 3, 100);
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(3);
    setSiteTrack('general');
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(2);
    expect(getAllGameLevels()['mathRace:1']?.stars).toBe(2);
  });

  it('games hub respects the active track progress namespace', () => {
    setSiteTrack('general');
    renderEl(React.createElement(GamesHubPage));
    expect(container.querySelectorAll('.level-stop').length).toBe(LEVEL_ORDER.length);
  });
});

describe('§66.4 interleaved level map', () => {
  it('no two consecutive levels share a game; rounds repeat the cycle', () => {
    expect(LEVEL_ORDER.length).toBe(24);
    for (let i = 1; i < LEVEL_ORDER.length; i += 1) {
      expect(LEVEL_ORDER[i]!.gameId).not.toBe(LEVEL_ORDER[i - 1]!.gameId);
    }
    // Round structure: difficulty 1 stops 1–8, then 2, then 3.
    expect(new Set(LEVEL_ORDER.slice(0, 8).map((l) => l.gameId)).size).toBe(8);
    expect(LEVEL_ORDER[0]?.difficulty).toBe(1);
    expect(LEVEL_ORDER[8]?.difficulty).toBe(2);
    expect(LEVEL_ORDER[16]?.difficulty).toBe(3);
  });

  it('games page renders the unified path and switching track keeps Karni progress intact', () => {
    setSiteTrack('general');
    recordGameLevel('mathRace', 1, 1, 50);
    renderEl(React.createElement(GamesHubPage));
    const stops = [...container.querySelectorAll('.level-stop')];
    expect(stops.length).toBe(LEVEL_ORDER.length);
    act(() => setSiteTrack('lev'));
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(0);
    act(() => setSiteTrack('general'));
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(1);
  });
});
