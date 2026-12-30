import type { GameId } from '../../games/meta';
import type { Difficulty } from '../../types';

/**
 * §70.2: two completely separate level maps. The Karni map draws only
 * from the Karni set; the Gifted map only from the Gifted set. Level
 * ids, titles and question pools never overlap (§70.3/§70.4).
 */

export type TrackLevelId =
  | 'karni-race-equations'
  | 'karni-series'
  | 'karni-analogies'
  | 'karni-words'
  | 'karni-memory'
  | 'karni-odd-shape'
  | 'karni-shapes'
  | 'karni-ladder'
  | 'gifted-defined-race'
  | 'gifted-arrow-series'
  | 'gifted-analogies'
  | 'gifted-two-blank'
  | 'gifted-input-output'
  | 'gifted-logic'
  | 'gifted-matrix'
  | 'gifted-ladder';

export interface TrackLevel {
  /** Unique across BOTH maps (validator §70.4). */
  id: TrackLevelId;
  gameId: GameId;
  difficulty: Difficulty;
  /** 1-based position inside its own track map. */
  number: number;
  title: string;
  topicTag: string;
}

const karniCycle: { id: TrackLevelId; gameId: GameId; title: string; topicTag: string }[] = [
  { id: 'karni-race-equations', gameId: 'mathRace', title: 'מירוץ החשבון והמשוואות', topicTag: 'חשבון ומשוואות' },
  { id: 'karni-series', gameId: 'series', title: 'סדרות מספרים', topicTag: 'סדרות מספרים' },
  { id: 'karni-analogies', gameId: 'analogies', title: 'מילים ואנלוגיות', topicTag: 'מילים ואנלוגיות' },
  { id: 'karni-words', gameId: 'words', title: 'מילים ויוצא דופן', topicTag: 'מילים ואנלוגיות' },
  { id: 'karni-memory', gameId: 'memory', title: 'תפוס את הצורה המסובבת', topicTag: 'מטריצות וסיבובי צורות' },
  { id: 'karni-odd-shape', gameId: 'oddOne', title: 'מי לא שייך לצורות?', topicTag: 'מטריצות וסיבובי צורות' },
  { id: 'karni-shapes', gameId: 'shapes', title: 'חשיבה מכנית: מנופים וכלים', topicTag: 'חשיבה מכנית' },
  { id: 'karni-ladder', gameId: 'ladder', title: 'קריאה מהירה והסקה', topicTag: 'הבנת הנקרא' },
];

const giftedCycle: { id: TrackLevelId; gameId: GameId; title: string; topicTag: string }[] = [
  { id: 'gifted-defined-race', gameId: 'mathRace', title: 'מירוץ הפעולה המוגדרת', topicTag: 'פעולה מוגדרת וקלט-פלט' },
  { id: 'gifted-arrow-series', gameId: 'series', title: 'סדרות חצים וסיבובים', topicTag: 'מטריצות רב-ממדיות וסדרות חצים' },
  { id: 'gifted-analogies', gameId: 'analogies', title: 'אנלוגיות ברמה גבוהה', topicTag: 'אנלוגיות וקשרים לוגיים' },
  { id: 'gifted-two-blank', gameId: 'words', title: 'השלמת משפטים כפולה', topicTag: 'השלמת משפטים כפולה' },
  { id: 'gifted-input-output', gameId: 'memory', title: 'זוגות קלט-פלט', topicTag: 'פעולה מוגדרת וקלט-פלט' },
  { id: 'gifted-logic', gameId: 'oddOne', title: 'הסקת מסקנות וטענות', topicTag: 'הסקת מסקנות וטענות' },
  { id: 'gifted-matrix', gameId: 'shapes', title: 'מטריצות 3×3 וסיבובים', topicTag: 'מטריצות רב-ממדיות וסדרות חצים' },
  { id: 'gifted-ladder', gameId: 'ladder', title: 'סולם ההיגיון והטענות', topicTag: 'בעיות קבוצות, הספק ותנועה' },
];

function buildMap(
  cycle: typeof karniCycle,
): TrackLevel[] {
  const levels: TrackLevel[] = [];
  for (const difficulty of [1, 2, 3] as Difficulty[]) {
    for (const entry of cycle) {
      levels.push({
        id: entry.id,
        gameId: entry.gameId,
        difficulty,
        number: levels.length + 1,
        title: entry.title,
        topicTag: entry.topicTag,
      });
    }
  }
  return levels;
}

/** Karni map (§70.2.1) — shown only in the Karni view. */
export const karniLevels: TrackLevel[] = buildMap(karniCycle);

/** Gifted map (§70.2.2) — shown only in the Gifted view. */
export const giftedLevels: TrackLevel[] = buildMap(giftedCycle);

export function levelsForTrack(track: 'karni' | 'gifted'): TrackLevel[] {
  return track === 'gifted' ? giftedLevels : karniLevels;
}
