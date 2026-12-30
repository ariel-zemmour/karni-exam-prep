import type { TopicId } from '../config/exam';
import type { Difficulty } from '../types';

/**
 * Game catalog (§19): every game declares its real mechanic and the Karni
 * topics it is allowed to draw from. The validator and tests check that
 * the declared mechanic matches the screen and that every question comes
 * from the Karni bank within these topics.
 */

export type GameId =
  | 'memory'
  | 'mathRace'
  | 'series'
  | 'oddOne'
  | 'analogies'
  | 'ladder'
  | 'shapes'
  | 'words';

export type GameMechanic =
  | 'race'
  | 'memory'
  | 'ladder'
  | 'drag-to-blank'
  | 'odd-one-out'
  | 'timed-shape-match'
  | 'word-builder'
  | 'series-tap'
  | 'analogy-fill';

export interface GameMeta {
  mechanic: GameMechanic;
  /** Karni bank topics this game may draw questions from. */
  topics: TopicId[];
}

export const GAME_META: Record<GameId, GameMeta> = {
  memory: { mechanic: 'memory', topics: ['figures'] },
  mathRace: { mechanic: 'race', topics: ['arithmetic'] },
  series: { mechanic: 'series-tap', topics: ['series'] },
  oddOne: { mechanic: 'odd-one-out', topics: ['figures'] },
  analogies: { mechanic: 'analogy-fill', topics: ['verbal'] },
  ladder: {
    mechanic: 'ladder',
    topics: ['arithmetic', 'wordproblems', 'series', 'figures', 'verbal'],
  },
  shapes: { mechanic: 'timed-shape-match', topics: ['figures'] },
  words: { mechanic: 'word-builder', topics: ['verbal'] },
};

/** DOM elements each mechanic must show on screen (checked by tests/e2e). */
export const MECHANIC_ELEMENTS: Record<GameMechanic, string[]> = {
  race: ['race-track', 'runner-child', 'runner-computer', 'finish-line'],
  memory: ['memory-board', 'memory-card'],
  ladder: ['ladder-visual', 'ladder-climber', 'ladder-rung'],
  'drag-to-blank': ['game-option'],
  'odd-one-out': ['game-option'],
  'timed-shape-match': ['game-option', 'game-stats'],
  'word-builder': ['word-tiles', 'word-tile'],
  'series-tap': ['game-option'],
  'analogy-fill': ['game-option'],
};

export type WorldId = 'math' | 'series' | 'verbal' | 'figures' | 'mixed';

export interface GameWorld {
  id: WorldId;
  gameIds: GameId[];
}

/** Worlds in order from easiest to hardest (§19.3). */
export const GAME_WORLDS: GameWorld[] = [
  { id: 'math', gameIds: ['mathRace'] },
  { id: 'series', gameIds: ['series'] },
  { id: 'verbal', gameIds: ['analogies', 'words'] },
  { id: 'figures', gameIds: ['memory', 'oddOne', 'shapes'] },
  { id: 'mixed', gameIds: ['ladder'] },
];

export const GAME_IDS: GameId[] = GAME_WORLDS.flatMap((world) => world.gameIds);

export interface LevelRef {
  gameId: GameId;
  difficulty: Difficulty;
  /** 1-based position on the whole map */
  number: number;
}

/**
 * §66.4 unified winding path: rounds of difficulty 1, then 2, then 3;
 * within each round every game appears once in rotation, so no two
 * consecutive levels share a mechanic.
 */
export const LEVEL_ORDER: LevelRef[] = ([1, 2, 3] as Difficulty[]).flatMap(
  (difficulty) =>
    GAME_IDS.map((gameId) => ({ gameId, difficulty, number: 0 })),
).map((level, index) => ({ ...level, number: index + 1 }));

export function levelKey(gameId: GameId, difficulty: Difficulty): string {
  return `${gameId}:${difficulty}`;
}

export function levelIndex(gameId: GameId, difficulty: Difficulty): number {
  return LEVEL_ORDER.findIndex(
    (level) => level.gameId === gameId && level.difficulty === difficulty,
  );
}

/**
 * One answered item in the end-of-game review (§20.2). Multiple-choice
 * games fill options + selected/correct indexes; memory/word games fill
 * child/correct texts or figures.
 */
export interface ReviewEntry {
  stem: string;
  figure?: import('../types').FigureSpec;
  options?: { text?: string; figure?: import('../types').FigureSpec }[];
  selectedIndex?: number | null;
  correctIndex?: number;
  childText?: string;
  correctText?: string;
  childFigure?: import('../types').FigureSpec;
  correctFigure?: import('../types').FigureSpec;
  isCorrect: boolean;
  explanation: string;
}

export interface GameEndResult {
  score: number;
  maxScore: number;
  correct: number;
  total: number;
  winner?: 'child' | 'computer';
  review?: ReviewEntry[];
}
