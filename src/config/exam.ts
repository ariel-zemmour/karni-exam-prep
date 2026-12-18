/**
 * Single source of truth for the exam structure, tracks and topics.
 * Change the target age, grade level and topic list here.
 */

export type TrackId = 'stage-a' | 'stage-b' | 'grades-7-9' | 'grades-7-9-en';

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
  | 'english';

export interface TrackConfig {
  id: TrackId;
  name: string;
  shortName: string;
  description: string;
}

export const examConfig = {
  siteName: 'מתכוננים למבחן קרני',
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
      description: 'מבנה מבחן הכניסה לכיתות ז׳–ט׳: כמותי, מילולי, צורני ומכניקה, ברמת קושי גבוהה (ללא פרק אנגלית).',
    },
    {
      id: 'grades-7-9-en',
      name: 'כניסה לז׳–ט׳ עם אנגלית',
      shortName: 'כניסה לז׳–ט׳ עם אנגלית',
      description: 'מבנה מבחן הכניסה לכיתות ח׳–ט׳ כולל פרק אנגלית: קריאת משפטים קצרים ובחירת משמעות.',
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
    {
      id: 'english',
      name: 'אנגלית',
      description: 'קריאת משפטים קצרים באנגלית ובחירת המשמעות הנכונה (מכיתה ח׳ ומעלה).',
      icon: '🔤',
      color: 'var(--topic-english)',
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
    // §31.2 grades 7–9 structure (chapter labels only, original items):
    // quantitative, verbal, figural, mechanical. English only aged 14+.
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
    'grades-7-9-en': [
      { topicId: 'arithmetic' as TopicId, count: 12 },
      { topicId: 'wordproblems' as TopicId, count: 12 },
      { topicId: 'series' as TopicId, count: 8 },
      { topicId: 'verbal' as TopicId, count: 10 },
      { topicId: 'sentences' as TopicId, count: 8 },
      { topicId: 'logic' as TopicId, count: 6 },
      { topicId: 'figures' as TopicId, count: 16 },
      { topicId: 'mechanics' as TopicId, count: 8 },
      { topicId: 'english' as TopicId, count: 20 },
    ],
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
    'grades-7-9-en': [
      'arithmetic',
      'wordproblems',
      'series',
      'verbal',
      'sentences',
      'logic',
      'figures',
      'mechanics',
      'english',
    ] as TopicId[],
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
