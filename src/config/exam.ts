/**
 * Single source of truth for the exam structure, tracks and topics.
 * Change the target age, grade level and topic list here.
 */
import { SITE_NAME } from './site';

export type TrackId = 'stage-a' | 'stage-b' | 'grades-7-9' | 'gifted' | 'reports';

/** §56.1: the two separate content sets. */
export type ContentSet = 'karni' | 'gifted';

/**
 * §56.1/§56.4: map an authoring track to its content set. The §54
 * gifted/reports authoring pools are removed by §56, so today every
 * track maps to 'karni'; a future gifted pool must use track
 * 'gifted' here (and only after institute confirmation, §56.2).
 */
export function contentSetOfTrack(track: TrackId): ContentSet {
  // §62: the Gifted set is now built (track 'gifted'); 'reports' was a
  // §54 authoring pool only and no longer generates items.
  return track === 'gifted' ? 'gifted' : 'karni';
}

export interface TopicConfig {
  id: TopicId;
  name: string;
  description: string;
  icon: string;
  color: string;
}

export type TopicId =
  | 'reading'
  | 'arithmetic'
  | 'verbal'
  | 'sentences'
  | 'wordproblems'
  | 'series'
  | 'figures'
  | 'logic'
  | 'mechanics'
  // §41: the 'english' topic id is kept in the type only so the removed
  // bank items keep their stored topicId (REMOVED-BY-OWNER-RULE); it is
  // never used by any track, exam, sheet, game, or video.
  | 'english';

export interface TrackConfig {
  id: TrackId;
  name: string;
  shortName: string;
  description: string;
}

export const examConfig = {
  siteName: SITE_NAME,
  tagline: 'תרגול מתקדם לקראת מבחן הכניסה לחטיבה',
  targetAgeLabel: 'גילאי 11–13',
  gradesLabel: 'כיתות ו׳–ז׳',
  questionCountPerExam: 100,
  defaultExamMinutes: 90,

  tracks: [
    {
      id: 'stage-a',
      name: 'קריאה ומתמטיקה',
      shortName: 'קריאה ומתמטיקה',
      description: 'הבנת הנקרא ברמה גבוהה ומתמטיקה של כיתות ה׳–ו׳: שברים, אחוזים, משוואות וגאומטרייה.',
    },
    {
      id: 'stage-b',
      name: 'חשיבה מתקדמת',
      shortName: 'חשיבה מתקדמת',
      description: 'מבחן הכניסה לחטיבה: אנלוגיות, השלמת משפטים, בעיות מילוליות, סדרות חשבוניות וסדרות צורניות ברמת כיתה ו׳.',
    },
    {
      id: 'grades-7-9',
      name: 'כניסה לז׳–ט׳',
      shortName: 'כניסה לז׳–ט׳',
      description: 'מבנה מבחן הכניסה לכיתות ז׳–ט׳: כמותי, מילולי, צורני ומכניקה, ברמת קושי גבוהה.',
    },
    {
      // §54.3: the new מבחן מחוננים library (Lev track), built from the
      // same generators and checked under §§18/25/48 rules by construction.
      id: 'gifted',
      name: 'מבחן מחוננים',
      shortName: 'מבחן מחוננים',
      description: 'תרגול ברמת מבחן המחוננים: כמותי, מילולי, צורני ומכניקה.',
    },
    {
      // §54.3: תעודות כיתה ה׳ וו׳ guide + practice sheet.
      id: 'reports',
      name: 'תעודות כיתה ה׳ וו׳',
      shortName: 'תעודות',
      description: 'מדריך קצר ותרגול בקריאת תעודות בית ספר.',
    },
  ] as TrackConfig[],

  topics: [
    {
      id: 'reading',
      name: 'הבנת הנקרא',
      description: 'קטעי קריאה מגוונים ברמה גבוהה: הסקה, אוצר מילים וניתוח טקסט.',
      icon: '📖',
      color: 'var(--topic-reading)',
    },
    {
      id: 'arithmetic',
      name: 'מתמטיקה',
      description: 'שברים, מספרים עשרוניים, אחוזים והפכיהם, משוואות, ממוצעים, הסתברות וגאומטרייה.',
      icon: '🔢',
      color: 'var(--topic-math)',
    },
    {
      id: 'verbal',
      name: 'אנלוגיות מילוליות',
      description: 'זיהוי קשר בין זוגות מילים, אוצר מילים, נרדפים והפכים, ויוצא דופן.',
      icon: '💬',
      color: 'var(--topic-verbal)',
    },
    {
      id: 'sentences',
      name: 'השלמת משפטים',
      description: 'משפטים מורכבים בקישוריות, סיבה ותוצאה, ניגוד והסקה.',
      icon: '✏️',
      color: 'var(--topic-sentence)',
    },
    {
      id: 'wordproblems',
      name: 'בעיות מילוליות',
      description: 'בעיות רב־שלביות: יחס, אחוזים, מהירות ומרחק, ממוצעים ומחירים.',
      icon: '🧮',
      color: 'var(--topic-math)',
    },
    {
      id: 'series',
      name: 'סדרות חשבוניות',
      description: 'חוקיות מורכבת: כפל וחילוק, חוקים משולבים, מספרים ראשוניים וריבועים.',
      icon: '📈',
      color: 'var(--topic-series)',
    },
    {
      id: 'figures',
      name: 'סדרות צורניות',
      description: 'מטריצות, סדרות צורניות, סיבוב ושיקוף, קיפולי נייר ורשתות קובייה.',
      icon: '🔷',
      color: 'var(--topic-shape)',
    },
    {
      id: 'logic',
      name: 'הגיון וחשיבה',
      description: 'הסקה לוגית, סידור ודירוג על סמך רמזים חלקיים.',
      icon: '🧠',
      color: 'var(--topic-logic)',
    },
    {
      id: 'mechanics',
      name: 'מכניקה',
      description: 'מנופים, כוחות וכלים: איזו אפשרות עובדת טוב יותר, ומה קורה למערכת.',
      icon: '⚖️',
      color: 'var(--topic-mechanics)',
    },
  ] as TopicConfig[],

  /** Composition of a full exam per track (question counts). */
  examComposition: {
    'stage-a': [
      { topicId: 'reading' as TopicId, count: 40 },
      { topicId: 'arithmetic' as TopicId, count: 60 },
    ],
    'stage-b': [
      { topicId: 'verbal' as TopicId, count: 20 },
      { topicId: 'sentences' as TopicId, count: 20 },
      { topicId: 'wordproblems' as TopicId, count: 20 },
      { topicId: 'series' as TopicId, count: 20 },
      { topicId: 'figures' as TopicId, count: 20 },
    ],
    // §31.2/§41 grades 7–9 structure (chapter labels only, original
    // items): quantitative, verbal, figural, mechanical. No English.
    'grades-7-9': [
      { topicId: 'arithmetic' as TopicId, count: 15 },
      { topicId: 'wordproblems' as TopicId, count: 15 },
      { topicId: 'series' as TopicId, count: 10 },
      { topicId: 'verbal' as TopicId, count: 12 },
      { topicId: 'sentences' as TopicId, count: 10 },
      { topicId: 'logic' as TopicId, count: 8 },
      { topicId: 'figures' as TopicId, count: 20 },
      { topicId: 'mechanics' as TopicId, count: 10 },
    ],
    // §56.2/§56.5: the Gifted set is EMPTY until the owner provides the
    // chapter list and samples (marked in reports/content-review.md).
    // No gifted exams/sheets are generated from invented chapters.
    gifted: [],
    // §54: the reports area is a guide + one practice sheet, no exams.
    reports: [{ topicId: 'reading' as TopicId, count: 10 }],
  } satisfies Record<TrackId, { topicId: TopicId; count: number }[]>,

  /** Chapters used when building review sheets, per track. */
  trackChapters: {
    'stage-a': ['reading', 'arithmetic'] as TopicId[],
    'stage-b': ['verbal', 'sentences', 'wordproblems', 'series', 'figures'] as TopicId[],
    'grades-7-9': [
      'arithmetic',
      'wordproblems',
      'series',
      'verbal',
      'sentences',
      'logic',
      'figures',
      'mechanics',
    ] as TopicId[],
    // §56.2: no gifted chapters until the owner provides them.
    gifted: [] as TopicId[],
    reports: ['reading'] as TopicId[],
  } satisfies Record<TrackId, TopicId[]>,

  levels: [
    { value: 1, name: 'רמה 1', short: 'קל' },
    { value: 2, name: 'רמה 2', short: 'בינוני' },
    { value: 3, name: 'רמה 3', short: 'מאתגר' },
  ],

  storage: {
    prefix: 'karni.v1.',
  },
} as const;

export function topicName(topicId: TopicId): string {
  return examConfig.topics.find((t) => t.id === topicId)?.name ?? topicId;
}

export function trackName(trackId: TrackId): string {
  return examConfig.tracks.find((t) => t.id === trackId)?.name ?? trackId;
}
