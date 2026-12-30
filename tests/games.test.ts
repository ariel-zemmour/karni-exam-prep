import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it } from 'vitest';
import React from 'react';
import GenericGame from '../src/games/GenericGame';
import MemoryGame from '../src/games/MemoryGame';
import RaceGame from '../src/games/RaceGame';
import WordsGame from '../src/games/WordsGame';
import {
  GAME_IDS,
  GAME_META,
  GAME_WORLDS,
  LEVEL_ORDER,
  MECHANIC_ELEMENTS,
} from '../src/games/meta';
import type { GameId } from '../src/games/meta';
import {
  buildGameQuestions,
  buildMemoryDeck,
  buildWordPuzzles,
  memoryPairCount,
} from '../src/games/questions';
import { ANTONYM_PAIRS, SYNONYM_PAIRS } from '../src/lib/generators';
import { auditQuestion } from '../src/lib/audit';
import {
  getCurrentLevel,
  getGameLevelRecord,
  isGameLevelUnlocked,
  recordGameLevel,
} from '../src/lib/storage';
import type { Difficulty } from '../src/types';

const ALLOWED_TOPICS = new Set([
  'reading',
  'arithmetic',
  'verbal',
  'sentences',
  'wordproblems',
  'series',
  'figures',
]);

describe('game catalog (§19.1/19.2)', () => {
  it('every game declares a known mechanic and Karni topics only', () => {
    for (const gameId of GAME_IDS) {
      const meta = GAME_META[gameId];
      expect(Object.keys(MECHANIC_ELEMENTS)).toContain(meta.mechanic);
      expect(meta.topics.length).toBeGreaterThan(0);
      for (const topic of meta.topics) expect(ALLOWED_TOPICS.has(topic)).toBe(true);
    }
  });

  it('worlds cover every game once and the level order is complete', () => {
    const inWorlds = GAME_WORLDS.flatMap((w) => w.gameIds);
    expect(new Set(inWorlds).size).toBe(GAME_IDS.length);
    expect(LEVEL_ORDER).toHaveLength(GAME_IDS.length * 3);
    expect(LEVEL_ORDER[0]).toMatchObject({ gameId: 'mathRace', difficulty: 1, number: 1 });
  });

  it('names match mechanics (race means race, ladder means ladder, pairs means memory)', () => {
    expect(GAME_META.mathRace.mechanic).toBe('race');
    expect(GAME_META.ladder.mechanic).toBe('ladder');
    expect(GAME_META.memory.mechanic).toBe('memory');
  });
});

describe('game questions come from the Karni bank and pass the audit', () => {
  const questionGames: GameId[] = ['mathRace', 'series', 'analogies', 'oddOne', 'shapes', 'ladder'];
  for (const gameId of questionGames) {
    it(`${gameId} draws only declared topics and every question passes §18`, () => {
      for (const difficulty of [1, 2, 3] as Difficulty[]) {
        const raws = buildGameQuestions(gameId, difficulty, 11);
        expect(raws).toHaveLength(10);
        for (const raw of raws) {
          expect(GAME_META[gameId].topics).toContain(raw.topicId);
          const outcome = auditQuestion({
            id: `test-${gameId}`,
            topicId: raw.topicId,
            track: 'stage-b',
            difficulty: raw.difficulty,
            stem: raw.stem,
            passageId: raw.passageId,
            figure: raw.figure,
            options: raw.options,
            correctIndex: raw.correctIndex,
            explanation: raw.explanation,
            relationLabel: raw.relationLabel,
          });
          expect(outcome.status, `${gameId} ${raw.stem.slice(0, 50)}`).not.toBe('fail');
        }
      }
    });
  }

  it('memory deck pairs identical bank shapes', () => {
    for (const difficulty of [1, 2, 3] as Difficulty[]) {
      const deck = buildMemoryDeck(difficulty, 5);
      expect(deck.cards).toHaveLength(memoryPairCount(difficulty) * 2);
      const byPair = new Map<number, string[]>();
      for (const card of deck.cards) {
        byPair.set(card.pairId, [...(byPair.get(card.pairId) ?? []), JSON.stringify(card.figure)]);
      }
      for (const figs of byPair.values()) {
        expect(figs).toHaveLength(2);
        expect(figs[0]).toBe(figs[1]);
      }
    }
  });

  it('word puzzles use only verbal-bank synonym/antonym partners', () => {
    const partners = new Set([
      ...SYNONYM_PAIRS.map((p) => p[1]),
      ...ANTONYM_PAIRS.map((p) => p[1]),
    ]);
    for (const difficulty of [1, 2, 3] as Difficulty[]) {
      const puzzles = buildWordPuzzles(difficulty, 5);
      expect(puzzles.length).toBeGreaterThan(0);
      for (const puzzle of puzzles) {
        expect(partners.has(puzzle.word)).toBe(true);
        expect(puzzle.hint).toContain(puzzle.sourceWord);
      }
    }
  });
});

describe('mechanic DOM elements (SSR render)', () => {
  const noop = () => undefined;

  it('race shows a track, two runners and a finish line', () => {
    const html = renderToString(
      React.createElement(RaceGame, {
        questions: buildGameQuestions('mathRace', 1, 3),
        difficulty: 1 as Difficulty,
        paused: false,
        onEnd: noop,
      }),
    );
    for (const cls of MECHANIC_ELEMENTS.race) expect(html).toContain(cls);
  });

  it('memory shows a flipping-card board', () => {
    const html = renderToString(
      React.createElement(MemoryGame, {
        difficulty: 1 as Difficulty,
        seed: 3,
        paused: false,
        onEnd: noop,
      }),
    );
    for (const cls of MECHANIC_ELEMENTS.memory) expect(html).toContain(cls);
  });

  it('ladder shows a visible ladder with a climber', () => {
    const html = renderToString(
      React.createElement(GenericGame, {
        questions: buildGameQuestions('ladder', 2, 3),
        ladder: true,
        paused: false,
        onEnd: noop,
      }),
    );
    for (const cls of MECHANIC_ELEMENTS.ladder) expect(html).toContain(cls);
  });

  it('words shows letter tiles', () => {
    const html = renderToString(
      React.createElement(WordsGame, {
        difficulty: 1 as Difficulty,
        seed: 3,
        paused: false,
        onEnd: noop,
      }),
    );
    for (const cls of MECHANIC_ELEMENTS['word-builder']) expect(html).toContain(cls);
  });
});

describe('level stars and unlocks persist in storage', () => {
  beforeEach(() => {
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
      key: () => null,
      length: 0,
    };
    Object.defineProperty(globalThis, 'localStorage', {
      value: stub,
      configurable: true,
    });
  });

  it('only the first level starts unlocked', () => {
    expect(isGameLevelUnlocked('mathRace', 1)).toBe(true);
    expect(isGameLevelUnlocked('mathRace', 2)).toBe(false);
    expect(isGameLevelUnlocked('ladder', 3)).toBe(false);
    expect(getCurrentLevel()).toEqual({ gameId: 'mathRace', difficulty: 1 });
  });

  // §66.4: the map is interleaved (race → next mechanic at the same
  // difficulty), so the next unlock after mathRace:1 is series:1.
  it('one star unlocks the next level; zero stars do not', () => {
    recordGameLevel('mathRace', 1, 0, 10);
    expect(isGameLevelUnlocked('series', 1)).toBe(false);
    recordGameLevel('mathRace', 1, 2, 80);
    expect(isGameLevelUnlocked('series', 1)).toBe(true);
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(2);
    expect(getCurrentLevel()).toEqual({ gameId: 'series', difficulty: 1 });
  });

  it('stars never decrease', () => {
    recordGameLevel('mathRace', 1, 3, 100);
    recordGameLevel('mathRace', 1, 1, 40);
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(3);
    expect(getGameLevelRecord('mathRace', 1).best).toBe(100);
  });
});
