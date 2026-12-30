import {
  ANTONYM_PAIRS,
  SYNONYM_PAIRS,
  generateAnalogy,
  generateArithmetic,
  generateFigureQuestion,
  generateOddShape,
  generateSeries,
  generateWordProblem,
} from '../lib/generators';
import type { RawQuestion } from '../lib/generators';
import { shape, shapeFigure } from '../lib/figures';
import { toRegular } from '../lib/finalLetters';
import { makeRng } from '../lib/rng';
import type { Difficulty, FigureCell, FigureSpec, ShapeKind } from '../types';
import type { GameId } from './meta';

/**
 * Game question builders (§19.2): every game draws only from the Karni
 * question bank — the same seeded generators used by review sheets and
 * exams — restricted to the game's declared topics in GAME_META.
 * Deterministic per (game, difficulty, seed) so the audit can replay them.
 */
export function buildGameQuestions(
  gameId: GameId,
  difficulty: Difficulty,
  seed: number,
  gifted?: boolean,
): RawQuestion[] {
  // §70.3: Gifted games draw from their own seeded pool (disjoint
  // seeds), so no question stem+options set is shared with Karni.
  const rng = makeRng(
    gifted
      ? `gifted-v70-${gameId}-${difficulty}-${seed}`
      : `game-${gameId}-${difficulty}-${seed}`,
  );
  switch (gameId) {
    case 'mathRace':
      return Array.from({ length: 10 }, () => generateArithmetic(rng, difficulty));
    case 'series':
      return Array.from({ length: 10 }, () => generateSeries(rng, difficulty));
    case 'analogies':
      return Array.from({ length: 10 }, () => generateAnalogy(rng, difficulty));
    case 'shapes':
      return Array.from({ length: 10 }, () => generateFigureQuestion(rng, difficulty));
    case 'oddOne':
      return Array.from({ length: 10 }, () => generateOddShape(rng, difficulty));
    case 'ladder': {
      const makers = [
        generateArithmetic,
        generateWordProblem,
        generateAnalogy,
        generateSeries,
        generateFigureQuestion,
      ] as const;
      return Array.from({ length: 10 }, (_, i) => {
        const maker = makers[Math.floor(rng.next() * makers.length)];
        const rungDifficulty: Difficulty = i < 3 ? 1 : i < 7 ? 2 : 3;
        return maker(rng, rungDifficulty);
      });
    }
    case 'memory':
    case 'words':
      // Custom mechanics: use buildMemoryDeck / buildWordPuzzles instead.
      return [];
  }
}

export interface MemoryDeckCard {
  key: number;
  pairId: number;
  figure: FigureSpec;
}

/** Karni figural vocabulary used by the bank's figure generators. */
const MEMORY_SHAPES: { kind: ShapeKind; fill: 'solid' | 'outline' | 'hatch' }[] = (
  [
    'circle',
    'square',
    'triangle',
    'star',
    'diamond',
    'pentagon',
    'hexagon',
  ] as ShapeKind[]
).flatMap(
  (kind): { kind: ShapeKind; fill: 'solid' | 'outline' | 'hatch' }[] =>
    (['solid', 'outline', 'hatch'] as const).map((fill) => ({ kind, fill })),
);

export function memoryPairCount(difficulty: Difficulty): number {
  return difficulty === 1 ? 6 : difficulty === 2 ? 8 : 10;
}

/** Matching-pairs deck built from the bank's figural shapes (kind × fill). */
export function buildMemoryDeck(
  difficulty: Difficulty,
  seed: number,
): { cards: MemoryDeckCard[]; columns: number } {
  const rng = makeRng(`memory-deck-${difficulty}-${seed}`);
  const pairCount = memoryPairCount(difficulty);
  const chosen = rng.shuffle(MEMORY_SHAPES).slice(0, pairCount);
  const cards: MemoryDeckCard[] = chosen.flatMap((entry, pairId) => {
    const figure = shapeFigure(
      shape(entry.kind, { fill: entry.fill, scale: 0.72 }),
    );
    return [
      { key: pairId * 2, pairId, figure },
      { key: pairId * 2 + 1, pairId, figure },
    ];
  });
  return {
    cards: rng.shuffle(cards),
    columns: difficulty === 3 ? 5 : 4,
  };
}

export interface WordPuzzle {
  word: string;
  hint: string;
  /** 'synonym' | 'antonym' relation to the hinted source word */
  relation: 'synonym' | 'antonym';
  sourceWord: string;
  tiles: { id: number; letter: string }[];
}

/**
 * Word-builder puzzles from the Karni verbal bank: the target word is the
 * synonym/antonym partner from the same tables the exam generators use.
 */
export function buildWordPuzzles(
  difficulty: Difficulty,
  seed: number,
): WordPuzzle[] {
  const rng = makeRng(`words-bank-${difficulty}-${seed}`);
  const entries: WordPuzzle[] = [];
  const addFrom = (
    pairs: [string, string][],
    relation: 'synonym' | 'antonym',
  ) => {
    for (const [sourceWord, word] of pairs) {
      const letters = Array.from(word);
      if (letters.length < 3) continue;
      entries.push({
        word,
        hint:
          relation === 'synonym'
            ? `המילה הנרדפת ל״${sourceWord}״`
            : `המילה ההפוכה ל״${sourceWord}״`,
        relation,
        sourceWord,
        tiles: [],
      });
    }
  };
  addFrom(SYNONYM_PAIRS, 'synonym');
  addFrom(ANTONYM_PAIRS, 'antonym');
  const byLength = (a: WordPuzzle, b: WordPuzzle) =>
    Array.from(a.word).length - Array.from(b.word).length;
  entries.sort(byLength);
  const pool =
    difficulty === 1
      ? entries.filter((e) => Array.from(e.word).length <= 3)
      : difficulty === 2
        ? entries.filter((e) => Array.from(e.word).length <= 4)
        : entries.filter((e) => Array.from(e.word).length >= 4);
  const picked = rng.shuffle(pool.length >= 6 ? pool : entries).slice(0, 10);
  return picked.map((entry) => {
    const letters = Array.from(entry.word).map((ch) => toRegular(ch));
    let tiles = rng.shuffle(letters.map((letter, i) => ({ id: i, letter })));
    let guard = 0;
    while (tiles.map((t) => t.letter).join('') === letters.join('') && guard < 20) {
      tiles = rng.shuffle(letters.map((letter, i) => ({ id: i, letter })));
      guard += 1;
    }
    return { ...entry, tiles };
  });
}

export function memoryCardCell(figure: FigureSpec): FigureCell | null {
  return figure.cells?.[0] ?? null;
}
