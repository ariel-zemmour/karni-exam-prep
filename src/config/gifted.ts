/**
 * §58.4: זמני, ממתין לאישור מהמכון — provisional Gifted chapter map
 * (STRUCTURE ONLY).
 *
 * Derived from the STRUCTURE (chapter types, difficulty, item format)
 * of two reference samples — a grade-6 sample (Gaonchik publisher) and
 * a grade-7 entrance sample (Noam institute). Neither sample is Lev.
 * No question, figure, option set or explanation from either sample
 * is reproduced here or anywhere in the Gifted set (§57.1).
 *
 * §62.2 supersedes §57.4's pre-confirmation ban: content is built
 * from this map NOW, every chapter labeled provisional; a chapter the
 * owner later rejects is hidden, not deleted (§25). Items are always
 * original (§60.1) and solver-checked (§18).
 */

import type { TopicId } from './exam';

/** §62.2: the provisional marker carried by every chapter. */
export const GIFTED_PROVISIONAL_LABEL = 'זמני, ממתין לאישור מהמכון';

export type GiftedDomain = 'verbal' | 'quantitative' | 'figural';

export interface GiftedChapter {
  id: string;
  domain: GiftedDomain;
  /** Hebrew chapter name as used in the §57.2 provisional map. */
  nameHe: string;
  /** §57.3 reference band: grade-6 sample → ages 10–11, grade-7 → 12–14. */
  referenceAges: string;
  /** §62.2: bank topic that serves this chapter (§62.2 label helper). */
  topicId?: TopicId;
  /** §62.4: chapter generator key (see giftedGenerators in content.ts). */
  generatorKey?: string;
}

/** §58.4: זמני, ממתין לאישור מהמכון. */
export const GIFTED_CHAPTERS: GiftedChapter[] = [
  // Verbal (§57.2)
  { id: 'analogy-relation', domain: 'verbal', nameHe: 'אנלוגיות עם קשר מוגדר (חלק ושלם, תפקיד, הפך, קטגוריה)', referenceAges: '10–14', topicId: 'verbal', generatorKey: 'analogy' },
  { id: 'sentence-connectors', domain: 'verbal', nameHe: 'השלמת משפט עם מילות קישור (למרות, לכן, כל כך ש)', referenceAges: '10–14', topicId: 'sentences', generatorKey: 'sentenceExtra' },
  { id: 'odd-word-out', domain: 'verbal', nameHe: 'מילה יוצאת דופן', referenceAges: '10–11', topicId: 'verbal', generatorKey: 'verbal' },
  { id: 'word-in-context', domain: 'verbal', nameHe: 'מילה בהקשר (משמעות מההקשר)', referenceAges: '10–14', topicId: 'verbal', generatorKey: 'verbalGifted' },
  { id: 'story-continuation', domain: 'verbal', nameHe: 'המשך סיפור', referenceAges: '10–14', topicId: 'sentences', generatorKey: 'sentence' },
  { id: 'two-blank-completion', domain: 'verbal', nameHe: 'השלמה בשני חסרים', referenceAges: '12–14', topicId: 'sentences', generatorKey: 'sentence' },
  { id: 'logical-statements', domain: 'verbal', nameHe: 'טענות לוגיות (האם נובע ש…)', referenceAges: '12–14', topicId: 'logic', generatorKey: 'logic' },
  // Quantitative (§57.2)
  { id: 'number-series', domain: 'quantitative', nameHe: 'סדרות מספרים', referenceAges: '10–14', topicId: 'series', generatorKey: 'series' },
  { id: 'percentages', domain: 'quantitative', nameHe: 'אחוזים (הנחה, עלייה)', referenceAges: '10–14', topicId: 'arithmetic', generatorKey: 'arithmetic' },
  { id: 'two-groups-overlap', domain: 'quantitative', nameHe: 'בעיות מילוליות עם שתי קבוצות וחפיפה', referenceAges: '12–14', topicId: 'wordproblems', generatorKey: 'wordproblem' },
  { id: 'one-unknown-equation', domain: 'quantitative', nameHe: 'משוואה בנעלם אחד עם מסגרת (□)', referenceAges: '10–14', topicId: 'wordproblems', generatorKey: 'wordproblem' },
  { id: 'rate-and-work', domain: 'quantitative', nameHe: 'בעיות קצב ועבודה', referenceAges: '12–14', topicId: 'mechanics', generatorKey: 'mechanics' },
  { id: 'belt-speed', domain: 'quantitative', nameHe: 'מהירות על מסוע נע', referenceAges: '12–14', topicId: 'mechanics', generatorKey: 'mechanics' },
  { id: 'input-output-table', domain: 'quantitative', nameHe: 'טבלת קלט–פלט (פונקציה)', referenceAges: '10–14', topicId: 'arithmetic', generatorKey: 'arithmetic' },
  { id: 'defined-operation', domain: 'quantitative', nameHe: 'פעולה מוגדרת על מספרים', referenceAges: '10–14', topicId: 'arithmetic', generatorKey: 'arithmetic' },
  // Figural (§57.2)
  { id: 'matrix-3x3', domain: 'figural', nameHe: 'מטריצת 3×3 (מילוי וספירה)', referenceAges: '10–14', topicId: 'figures', generatorKey: 'figure' },
  { id: 'shape-series-rotation', domain: 'figural', nameHe: 'סדרת צורות בסיבוב בצעד אחד', referenceAges: '10–14', topicId: 'figures', generatorKey: 'figure' },
  { id: 'arrow-series', domain: 'figural', nameHe: 'סדרת חיצים בסיבוב קבוע', referenceAges: '10–14', topicId: 'figures', generatorKey: 'figure' },
  { id: 'mirror-vs-rotation', domain: 'figural', nameHe: 'תמונת מראה מול סיבוב', referenceAges: '10–14', topicId: 'figures', generatorKey: 'figure' },
  { id: 'odd-figure-out', domain: 'figural', nameHe: 'צורה יוצאת דופן', referenceAges: '10–11', topicId: 'figures', generatorKey: 'figure' },
  { id: 'dots-per-column', domain: 'figural', nameHe: 'ספירת נקודות לפי עמודה', referenceAges: '10–14', topicId: 'figures', generatorKey: 'figure' },
];

export const GIFTED_CHAPTER_IDS: string[] = GIFTED_CHAPTERS.map((c) => c.id);

export function giftedChapterById(id: string): GiftedChapter | undefined {
  return GIFTED_CHAPTERS.find((c) => c.id === id);
}
