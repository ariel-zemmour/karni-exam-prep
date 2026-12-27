import type { Difficulty } from '../types';
import type { RawQuestion } from './generators';
import {
  ANTONYM_PAIRS,
  GIFTED_ANTONYM_PAIRS,
  GIFTED_IDIOM_PAIRS,
  GIFTED_SYNONYM_PAIRS,
  SYNONYM_PAIRS,
} from './generators';
import type { Rng } from './rng';

function makeOpts(
  rng: Rng,
  correct: string,
  distractors: string[],
): { options: { text: string }[]; correctIndex: number } {
  const chosen: string[] = [];
  for (const d of distractors) {
    if (d !== correct && !chosen.includes(d)) chosen.push(d);
    if (chosen.length === 3) break;
  }
  let pad = 1;
  while (chosen.length < 3) {
    const candidate = /^\d+$/.test(correct)
      ? String(Number(correct) + pad)
      : ['אחרת', 'נוספת', 'שונה'][pad - 1] ?? `נוספת ${pad}`;
    if (candidate !== correct && !chosen.includes(candidate)) chosen.push(candidate);
    pad += 1;
  }
  const all = [correct, ...chosen];
  const shuffled = rng.shuffle(all);
  return {
    options: shuffled.map((text) => ({ text })),
    correctIndex: shuffled.indexOf(correct),
  };
}

function pickOthers(rng: Rng, pool: string[], correct: string, count = 3): string[] {
  return rng.shuffle(pool.filter((value) => value !== correct)).slice(0, count);
}

const BOY_NAMES = ['דני', 'יוסי', 'אורי', 'נועם', 'איתי', 'רון', 'עומר', 'אלון'];

// ------------------------------------------------------------------ sentences

const COVER_PAIRS: [string, string][] = [
  ['יד', 'כפפה'],
  ['רגל', 'נעל'],
  ['ראש', 'כובע'],
  ['עין', 'משקפיים'],
  ['אצבע', 'טבעת'],
  ['צוואר', 'צעיף'],
];

const YOUNG_PAIRS: [string, string][] = [
  ['הכלבה', 'גור'],
  ['החתולה', 'חתלתול'],
  ['התרנגולת', 'אפרוח'],
  ['הפרה', 'עגל'],
  ['הכבשה', 'טלה'],
  ['הסוסה', 'סייח'],
];

const PLACE_PAIRS: [string, string][] = [
  ['לספרייה', 'לקרוא ספרים'],
  ['למגרש', 'לשחק כדורגל'],
  ['לבריכה', 'לשחות'],
  ['למטבח', 'לבשל ארוחה'],
  ['לכיתה', 'ללמוד'],
  ['לגינה', 'לשתול פרחים'],
];

const TOOL_PAIRS: [string, string][] = [
  ['הרופא', 'בסטטוסקופ'],
  ['הצייר', 'במברשת'],
  ['הצלם', 'במצלמה'],
  ['הטבח', 'במחבת'],
  ['הספר', 'במספריים'],
  ['הנגר', 'בפטיש'],
];

const MATERIAL_PAIRS: [string, string][] = [
  ['השולחן', 'עץ'],
  ['הסוודר', 'צמר'],
  ['הלחם', 'קמח'],
  ['המסמר', 'ברזל'],
  ['הספסל', 'עץ'],
  ['המפתח', 'מתכת'],
];

const PART_PAIRS: [string, string][] = [
  ['גלגל', 'המכונית'],
  ['חלון', 'הבית'],
  ['עלה', 'העץ'],
  ['דלת', 'הארון'],
  ['מסך', 'הטלפון'],
  ['ידית', 'הדלת'],
];

interface SentenceFrame {
  stem: string;
  correct: string;
  wrongs: string[];
  explanation: string;
}

const MANUAL_SENTENCES: SentenceFrame[] = [
  { stem: 'אף שהתרגילים היו קשים, הוא לא ויתר והמשיך □ עד שהצליח לפתור אותם.', correct: 'להתמיד', wrongs: ['להתייאש', 'לוותר', 'לישון'], explanation: 'אף שהתרגילים היו קשים, ההתמדה היא שהובילה לפתרון.' },
  { stem: 'העיר גדלה במהירות, וכתוצאה מכך נבנו בה □ חדשות למשפחות רבות.', correct: 'דירות', wrongs: ['חומות', 'גדרות', 'מחסנים'], explanation: 'גידול מהיר באוכלוסייה מחייב בניית דירות חדשות.' },
  { stem: 'לא די לדעת את התשובה; יש גם להסביר את □ שהוביל אליה.', correct: 'ההיגיון', wrongs: ['המחיר', 'השעה', 'הצבע'], explanation: 'הסבר טוב מראה את ההיגיון והדרך שהובילו לתשובה.' },
  { stem: 'המחקר נערך ביסודיות, ולכן מסקנותיו נחשבו □ על ידי המומחים.', correct: 'מבוססות', wrongs: ['מפוקפקות', 'מקריות', 'חסרות ערך'], explanation: 'מחקר יסודי מביא למסקנות מבוססות ומהימנות.' },
  { stem: 'המדריך הסביר בבהירות ובסבלנות, ולכן דבריו היו □ לכולם.', correct: 'מובנים', wrongs: ['מבלבלים', 'סתומים', 'מסוכנים'], explanation: 'הסבר בהיר וסבלני הופך את הדברים למובנים.' },
  { stem: 'הקבוצה תכננה את המסע בקפידה, כדי □ בעיות בדרך.', correct: 'למנוע', wrongs: ['ליצור', 'להגדיל', 'להסתיר'], explanation: 'תכנון קפדני נועד למנוע בעיות מבעוד מועד.' },
  { stem: 'הטקסט היה סתום ומלא מושגים זרים, ולכן הקוראים התקשו □ את רעיונותיו.', correct: 'להבין', wrongs: ['לזכור', 'לצייר', 'להעתיק'], explanation: 'טקסט סתום וזר מקשה על הבנת הרעיונות שבו.' },
  { stem: 'אף על פי שהיו לו אמצעים רבים, הוא בחר לחסוך □ לימודים עתידיים.', correct: 'לקראת', wrongs: ['במקום', 'בעזרת', 'בזמן'], explanation: 'חיסכון כסף נעשה לקראת צורך עתידי, כמו לימודים.' },
  { stem: 'הראיות שהוצגו היו משכנעות, ולכן השופטים □ את טענת התביעה.', correct: 'קיבלו', wrongs: ['דחו', 'שכחו', 'הסתירו'], explanation: 'ראיות משכנעות מובילות לקבלת הטענה.' },
  { stem: 'הפרח זקוק לאור ולמים; בלעדיהם הוא עלול □.', correct: 'לנבול', wrongs: ['לפרוח', 'לגדול', 'להתחזק'], explanation: 'בלי אור ומים הפרח נובל ולא מתפתח.' },
  { stem: 'ההמצאה החדשה חסכה זמן רב, ולכן מפעלים רבים □ לאמץ אותה.', correct: 'מיהרו', wrongs: ['סירבו', 'חששו', 'שכחו'], explanation: 'המצאה שחוסכת זמן נחשקת על ידי מפעלים.' },
  { stem: 'הוויכוח התנהל בכבוד הדדי, אף שהדעות היו □ זו מזו.', correct: 'רחוקות', wrongs: ['זהות', 'קרובות', 'תואמות'], explanation: 'אפשר להתווכח בכבוד גם כאשר הדעות רחוקות.', },
];

function sentenceFromPairs(
  rng: Rng,
  difficulty: Difficulty,
  pairs: [string, string][],
  build: (name: string, pair: [string, string]) => SentenceFrame,
  relationLabel: string,
): RawQuestion {
  const name = rng.pick(BOY_NAMES);
  const pair = rng.pick(pairs);
  const frame = build(name, pair);
  const opts = makeOpts(rng, frame.correct, frame.wrongs);
  return {
    topicId: 'sentences',
    difficulty,
    stem: frame.stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: frame.explanation,
    relationLabel,
  };
}

interface DualFrame {
  stem: string;
  correct: string;
  wrongs: string[];
  explanation: string;
}

const DUAL_FRAMES: DualFrame[] = [
  {
    stem: '{name} חקר את התופעה □, ולבסוף □ את מסקנותיו.',
    correct: 'ביסודיות / פרסם',
    wrongs: ['בחיפזון / הסתיר', 'בקול / שכח', 'בשתיקה / מחק'],
    explanation: 'חוקר רציני חוקר ביסודיות, ובסוף הוא מפרסם את מסקנותיו.',
  },
  {
    stem: '{name} קרא את השאלה פעמיים, אך עדיין לא □ את התשובה וגם לא □ עליה לחבריו.',
    correct: 'מצא / סיפר',
    wrongs: ['כתב / מחק', 'שכח / הסתיר', 'מחק / שכח'],
    explanation: 'קריאה כפולה מסייעת למצוא את התשובה, אך כאן היא עדיין לא נמצאה ולא סופרה.',
  },
  {
    stem: 'הגשם □ בערב, ולכן הילדים □ לצאת לטיול.',
    correct: 'פסק / יכלו',
    wrongs: ['התחיל / לא יכלו', 'התחזק / מיהרו', 'ירד / ביקשו'],
    explanation: 'לאחר שהגשם פסק, הילדים יכלו לצאת לטיול.',
  },
  {
    stem: '{name} התאמץ מאוד ובזכות זאת □ לבסוף, וכולם □ לו.',
    correct: 'הצליח / שמחו',
    wrongs: ['נכשל / התאכזבו', 'ויתר / בכו', 'נרדם / צחקו'],
    explanation: 'מאמץ רב מוביל בדרך כלל להצלחה, וכולם שמחים עליה.',
  },
  {
    stem: 'ההרצאה הייתה ארוכה ומרוכבת, אף שהתלמידים □ בעניין רב וגם □ הערות.',
    correct: 'הקשיבו / רשמו',
    wrongs: ['התעלמו / מחקו', 'ישנו / שכחו', 'שיחקו / קרעו'],
    explanation: 'המילה אף על פי מציינת ניגוד: ההרצאה הייתה ארוכה, אך התלמידים הקשיבו ורשמו הערות.',
  },
  {
    stem: '{name} שמר את הכסף בכל חודש, כדי שבעתיד יוכל □ לימודים וגם □ ספרים.',
    correct: 'לממן / לקנות',
    wrongs: ['לבזבז על / לזרוק', 'לוותר על / לשכוח', 'להסתמך על / לבקש'],
    explanation: 'חיסכון חודשי קבוע נועד לממן הוצאות עתידיות, כמו לימודים וספרים.',
  },
  {
    stem: 'השופטים בחנו את הראיות □, ולכן החלטתם הייתה □.',
    correct: 'בקפידה / מנומקת',
    wrongs: ['בחיפזון / שגויה', 'בעצימת עיניים / מקרית', 'בקול רם / מהירה'],
    explanation: 'בחינה בקפידה מובילה להחלטה מנומקת ומבוססת.',
  },
  {
    stem: '{name} לא ויתר על המשימה, אף שהייתה □ ודרשה זמן □.',
    correct: 'קשה / רב',
    wrongs: ['קלה / קצר', 'מהנה / קצר', 'קצרה / מעט'],
    explanation: 'הניגוד במשפט מתאים לקושי המשימה ולזמן הרב שהיא דרשה.',
  },
];

function generateDualSentence(rng: Rng, difficulty: Difficulty): RawQuestion {
  const frame = rng.pick(DUAL_FRAMES);
  const name = rng.pick(BOY_NAMES);
  const stem = frame.stem.replace('{name}', name).replace(/□/g, '____');
  const opts = makeOpts(rng, frame.correct, frame.wrongs);
  return {
    topicId: 'sentences',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: frame.explanation,
    relationLabel: 'השלמת משפט (שני חסרים)',
  };
}

export function generateSentence(rng: Rng, difficulty: Difficulty): RawQuestion {
  if (difficulty >= 2 && rng.chance(0.25)) {
    return generateDualSentence(rng, difficulty);
  }
  const manualChance = difficulty === 1 ? 0.35 : difficulty === 2 ? 0.2 : 0.45;
  if (rng.chance(manualChance)) {
    const frame = rng.pick(MANUAL_SENTENCES);
    const opts = makeOpts(rng, frame.correct, frame.wrongs);
    return {
      topicId: 'sentences',
      difficulty,
      stem: frame.stem,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: frame.explanation,
      relationLabel: 'השלמת משפט',
    };
  }
  const family = rng.int(0, difficulty === 1 ? 3 : 6);
  switch (family) {
    case 0: {
      return sentenceFromPairs(rng, difficulty, COVER_PAIRS, (name, [body, garment]) => ({
        stem: `${name} שם □ על ה${body}.`,
        correct: garment,
        wrongs: pickOthers(rng, COVER_PAIRS.map((p) => p[1]), garment),
        explanation: `${garment} שמים על ה${body}, ולכן זאת המילה המתאימה.`,
      }), 'כיסוי מתאים');
    }
    case 1: {
      return sentenceFromPairs(rng, difficulty, YOUNG_PAIRS, (_name, [adult, young]) => ({
        stem: `${adult} המליטה □ קטן וחמוד.`,
        correct: young,
        wrongs: pickOthers(rng, YOUNG_PAIRS.map((p) => p[1]), young),
        explanation: `הצעיר של ${adult} הוא ${young}.`,
      }), 'אמא וצעיר');
    }
    case 2: {
      return sentenceFromPairs(rng, difficulty, PLACE_PAIRS, (name, [place, action]) => ({
        stem: `${name} הלך □ כדי ${action}.`,
        correct: place,
        wrongs: pickOthers(rng, PLACE_PAIRS.map((p) => p[0]), place),
        explanation: `הולכים ${place} כדי ${action}.`,
      }), 'מקום ופעולה');
    }
    case 3: {
      return sentenceFromPairs(rng, difficulty, TOOL_PAIRS, (_name, [profession, tool]) => ({
        stem: `${profession} משתמש □ בעבודתו.`,
        correct: tool,
        wrongs: pickOthers(rng, TOOL_PAIRS.map((p) => p[1]), tool),
        explanation: `${profession} משתמש ${tool} בעבודה שלו.`,
      }), 'מקצוע וכלי');
    }
    case 4: {
      return sentenceFromPairs(rng, difficulty, MATERIAL_PAIRS, (_name, [product, material]) => ({
        stem: `${product} עשוי מ□.`,
        correct: material,
        wrongs: pickOthers(rng, MATERIAL_PAIRS.map((p) => p[1]), material),
        explanation: `${product} עשוי מ${material}.`,
      }), 'מוצר וחומר');
    }
    case 5: {
      return sentenceFromPairs(rng, difficulty, PART_PAIRS, (_name, [part, whole]) => ({
        stem: `ה${part} הוא חלק חשוב של □.`,
        correct: whole,
        wrongs: pickOthers(rng, PART_PAIRS.map((p) => p[1]), whole),
        explanation: `ה${part} הוא חלק של ${whole}.`,
      }), 'חלק ושלם');
    }
    default: {
      const frame = rng.pick(MANUAL_SENTENCES);
      const opts = makeOpts(rng, frame.correct, frame.wrongs);
      return {
        topicId: 'sentences',
        difficulty,
        stem: frame.stem,
        options: opts.options,
        correctIndex: opts.correctIndex,
        explanation: frame.explanation,
        relationLabel: 'השלמת משפט',
      };
    }
  }
}

// ------------------------------------------------------------- reading passages

export interface GeneratedReading {
  title: string;
  text: string;
  questions: RawQuestion[];
}

const EXPEDITION_SITES: [string, string, string][] = [
  [
    'במדבר',
    'לצמחי המדבר עלים קטנים ומכוסים בשכבת שעווה, המפחיתה את איבוד המים',
    'התאמות המפחיתות איבוד מים מסייעות לצמח לשרוד בחום וביובש',
  ],
  [
    'על חוף הים',
    'לצמחי החוף שורשים ארוכים המתפשטים לצדדים וסופגים מי גשם נדירים',
    'שורשים רחבים מאפשרים לצמח לנצל מים המצויים בכמות קטנה',
  ],
  [
    'בהרים הגבוהים',
    'העצים בהרים הגבוהים נמוכים, וצמיחתם איטית בגלל הקור והרוח',
    'גובה נמוך וצמיחה איטית הם התאמה לתנאי ההר הקשים',
  ],
  [
    'בביצה',
    'לצמחי הביצה עלים צפים ורחבים הצפים על פני המים',
    'עלים צפים מאפשרים לצמח לקלוט אור שמש אף שהקרקעית מכוסה מים',
  ],
];

const EXPERIMENT_VARIABLES: [string, string, string][] = [
  ['כמות האור', 'חשיכה חלקית', 'אור מלא מן החלון'],
  ['טמפרטורת הגידול', 'טמפרטורה של 18 מעלות', 'טמפרטורה של 26 מעלות'],
  ['תדירות ההשקיה', 'השקיה פעם בשבוע', 'השקיה בכל יומיים'],
];

const OBSERVATORY_OBJECTS: [string, string, string][] = [
  ['מחברת תצפיות', 'ליד הטלסקופ שבמעבדת המדעים', 'השם הרשום בעמוד הראשון'],
  ['מצלמת מועדון האסטרונומיה', 'על ספסל בחצר בית הספר', 'מדבקה עם מספר אישי על הגוף'],
  ['מפתח לארון המכשירים', 'מתחת למגירת השרטוט', 'תגית עם שם הכיתה על הטבעת'],
];

const WATER_ACTIONS: [string, string][] = [
  ['התקינו ברזים חסכוניים בכיתות', 'החליפו את ההשקיה בטפטוף'],
  ['תיקנו נזילות בצנרת הישנה', 'הוסיפו מד מים ליד הגינה'],
  ['הציבו שלטי תזכורת ליד הכיורים', 'החליפו את ממטרות הגינה בטפטוף'],
];

const WEATHER_PLACES = ['בהרי יהודה', 'בעמק יזרעאל', 'בנגב', 'בגליל העליון'];
const WEATHER_MONTHS = ['בחודש ינואר', 'בחודש פברואר', 'בחודש מרץ', 'בחודש דצמבר'];

function readingQuestion(
  rng: Rng,
  difficulty: Difficulty,
  stem: string,
  correct: string,
  wrongs: string[],
  explanation: string,
): RawQuestion {
  const opts = makeOpts(rng, correct, wrongs);
  return {
    topicId: 'reading',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation,
  };
}

function expeditionPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const child = rng.pick(BOY_NAMES);
  const [place, observation, inference] = rng.pick(EXPEDITION_SITES);
  const text = `${child} הצטרף למשלחת תלמידים שחקרה את הסביבה ${place}. התלמידים תיעדו את תצפיותיהם במחברת, מדדו טמפרטורה והשוו בין אזורים שונים. הם הבחינו כי ${observation}. מן הממצאים הסיקו התלמידים כי ${inference}. בסוף המחקר הציגה הקבוצה את מסקנותיה בפני הכיתה.`;
  return {
    title: `משלחת המחקר של ${child}`,
    text,
    questions: [
      readingQuestion(rng, difficulty, 'מהי הכותרת המתאימה ביותר לקטע?', 'מחקר תלמידים על התאמות של צמחים לסביבתם', ['טיול משפחתי לחוף הים', 'תחרות ספורט בין כיתות', 'סיפור על בניית בית עץ'], 'הקטע מתאר מחקר שיטתי של צמחים בסביבתם.'),
      readingQuestion(rng, difficulty, 'היכן נערך המחקר?', place, pickOthers(rng, EXPEDITION_SITES.map((s) => s[0]), place), `המחקר נערך ${place}.`),
      readingQuestion(rng, difficulty, 'איזו תצפית רשמו התלמידים?', observation, pickOthers(rng, EXPEDITION_SITES.map((s) => s[1]), observation), `התלמידים הבחינו כי ${observation}.`),
      readingQuestion(rng, difficulty, 'איזו מסקנה הסיקו התלמידים מן הממצאים?', inference, pickOthers(rng, EXPEDITION_SITES.map((s) => s[2]), inference), `מן התצפיות הסיקו כי ${inference}.`),
      readingQuestion(rng, difficulty, 'מדוע חשוב שהתלמידים מדדו ותיעדו את הממצאים?', 'כדי להסיק מסקנות מן הממצאים ולהשוות בין האזורים', ['כדי למלא את זמן השיעור', 'כדי לצלם תמונות למזכרת', 'כדי למכור את המחברת'], 'תיעוד הממצאים והשוואתם בין האזורים מאפשרים להסיק מסקנות.'),
    ],
  };
}

function experimentPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const child = rng.pick(BOY_NAMES);
  const plant = rng.pick(['נבטי שעועית', 'נבטי חיטה', 'נבטי אפונה']);
  const [variable, lowDesc, highDesc] = rng.pick(EXPERIMENT_VARIABLES);
  const lowHeight = rng.int(4, 9);
  const advantage = rng.int(3, 8);
  const highHeight = lowHeight + advantage;
  const days = rng.int(8, 14);
  const text = `${child} וכיתה ו׳ ערכו ניסוי מבוקר בנבטי צמחים. הם גידלו שתי קבוצות של ${plant}: קבוצה אחת קיבלה ${lowDesc}, והקבוצה השנייה קיבלה ${highDesc}; כל שאר התנאים היו זהים. במשך ${days} ימים נמדד גובה הנבטים. בסוף הניסוי הגיעו נבטי הקבוצה השנייה לגובה של ${highHeight} סנטימטרים בממוצע, ואילו נבטי הקבוצה הראשונה הגיעו ל־${lowHeight} סנטימטרים בממוצע.`;
  return {
    title: `הניסוי המבוקר של ${child}`,
    text,
    questions: [
      readingQuestion(rng, difficulty, 'מהי מטרת הניסוי?', `לבדוק כיצד ${variable} משפיעה על גובה הנבטים`, ['לבדוק איזה צמח טעים יותר', 'למדוד את גובה הבניין', 'לבדוק מי ינצח בתחרות ריצה'], 'הניסוי בודק את השפעת הגורם הנחקר על הגובה.'),
      readingQuestion(rng, difficulty, 'מה השתנה בין שתי הקבוצות?', variable, pickOthers(rng, EXPERIMENT_VARIABLES.map((v) => v[0]), variable), `בין הקבוצות השתנה רק ${variable}.`),
      readingQuestion(rng, difficulty, 'מה נמדד במהלך הניסוי?', 'גובה הנבטים', ['טמפרטורת החדר', 'מספר העלים הכולל של כל הצמחים בעולם', 'מחיר הזרעים'], 'במשך ימי הניסוי נמדד גובה הנבטים.'),
      readingQuestion(rng, difficulty, 'איזו מסקנה נתמכת בנתונים?', `יותר ${variable} הביא בתנאי הניסוי לנבטים גבוהים יותר`, [`פחות ${variable} הביא לנבטים גבוהים יותר`, 'לגובה הנבטים אין קשר לתנאי הגידול', 'הנבטים גדלו בגלל המדידה עצמה'], 'הקבוצה שקיבלה יותר מהגורם הנחקר גדלה יותר.'),
      readingQuestion(rng, difficulty, 'מדוע חשוב שרק גורם אחד ישתנה בין הקבוצות?', 'כדי לייחס את ההבדל בגובה לגורם שנבדק', ['כדי שהניסוי יימשך זמן רב יותר', 'כדי לחסוך במים', 'כדי שהתלמידים יתבלבלו פחות'], 'כאשר רק גורם אחד משתנה, אפשר לקשור אליו את ההבדל בתוצאות.'),
    ],
  };
}

function budgetPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const child = rng.pick(BOY_NAMES);
  const priceA = rng.int(15, difficulty === 3 ? 180 : 120);
  const priceB = rng.int(15, difficulty === 3 ? 160 : 110);
  const total = priceA + priceB;
  const remaining = rng.int(20, 150);
  const budget = total + remaining;
  const text = `ועדת התלמידים של כיתה ו׳, ובראשה ${child}, תכננה תערוכת מדע שנתית. להדפסת הכרזות הוקצו ${priceA} שקלים, ולרכישת כלי ניסוי הוקצו ${priceB} שקלים. התקציב הכולל שהוענק לתערוכה היה ${budget} שקלים. לאחר תשלום שני הסעיפים נותרו בוועדה ${remaining} שקלים לפרסי התערוכה.`;
  const totalWrongs = [total + 10, total - 10 > 0 ? total - 10 : total + 20, budget].filter((n) => n !== total).map(String);
  const remainingWrongs = [remaining + 10, remaining - 10 > 0 ? remaining - 10 : remaining + 20, total].filter((n) => n !== remaining).map(String);
  return {
    title: `תקציב התערוכה של ${child}`,
    text,
    questions: [
      readingQuestion(rng, difficulty, 'מהו הנושא העיקרי של הקטע?', 'תכנון תקציב של תערוכת מדע כיתתית', ['תיאור של טיול שנתי', 'בחירת נבחרת כדורגל', 'סיפור על חנות ספרים'], 'הקטע מתאר כיצד חולק תקציב התערוכה בין סעיפיו.'),
      readingQuestion(rng, difficulty, 'כמה הוקצו להדפסת הכרזות?', String(priceA), pickOthers(rng, [priceA + 10, priceA - 5 > 0 ? priceA - 5 : priceA + 20, priceB, budget].map(String), String(priceA)), `להדפסת הכרזות הוקצו ${priceA} שקלים.`),
      readingQuestion(rng, difficulty, 'כמה הוקצו יחד לכלים ולהכרזות?', String(total), totalWrongs, `מחברים ${priceA} ו־${priceB} ומקבלים ${total} שקלים.`),
      readingQuestion(rng, difficulty, 'כמה נותר מתקציב התערוכה הכולל?', String(remaining), remainingWrongs, `מן התקציב ${budget} מחסירים ${total} ונותר ${remaining}.`),
      readingQuestion(rng, difficulty, 'לאילו מטרה יועד הכסף שנותר?', 'לפרסי התערוכה', ['לקניית ספרי לימוד', 'להארכת יום הלימודים', 'לנסיעה טיולית'], 'הכסף שנותר יועד לפרסי התערוכה.'),
    ],
  };
}

function observatoryPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const child = rng.pick(BOY_NAMES);
  const [object, place, mark] = rng.pick(OBSERVATORY_OBJECTS);
  const owner = rng.pick(BOY_NAMES.filter((n) => n !== child));
  const text = `לאחר מפגש מועדון האסטרונומיה נמצא ${object} ${place}. על החפץ היה סימן מזהה: ${mark}. ${child} השווה את הסימן לרשימת חברי המועדון והסיק כי החפץ שייך ל${owner}, חבר המועדון שהגיע באותו יום למפגש. הוא מסר את החפץ לרכזת המועדון כדי להשיבו לבעליו.`;
  return {
    title: `החפץ שנמצא אחרי המפגש`,
    text,
    questions: [
      readingQuestion(rng, difficulty, 'מה נמצא לאחר מפגש המועדון?', object, pickOthers(rng, OBSERVATORY_OBJECTS.map((o) => o[0]), object), `נמצא ${object}.`),
      readingQuestion(rng, difficulty, 'היכן נמצא החפץ?', place, pickOthers(rng, OBSERVATORY_OBJECTS.map((o) => o[1]), place), `החפץ נמצא ${place}.`),
      readingQuestion(rng, difficulty, 'כיצד זוהה בעל החפץ?', `לפי ${mark}`, pickOthers(rng, OBSERVATORY_OBJECTS.map((o) => o[2]), mark).map((m) => `לפי ${m}`), `הסימן המזהה היה ${mark}.`),
      readingQuestion(rng, difficulty, `איזו מסקנה הסיק ${child}?`, `החפץ שייך ל${owner}`, ['החפץ שייך למורה למתמטיקה', 'החפץ אבד לפני שבוע', 'אין דרך לזהות את בעל החפץ'], 'ההשוואה לרשימה הובילה למסקנה שהחפץ של חבר המועדון.'),
      readingQuestion(rng, difficulty, `מדוע מסר ${child} את החפץ לרכזת?`, 'כדי להשיב את החפץ לבעליו', ['כדי לשמור אותו לעצמו', 'כדי למכור אותו', 'כדי להסתירו מן המועדון'], 'החפץ נמסר לרכזת כדי שיושב לבעליו.'),
    ],
  };
}

function waterPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const child = rng.pick(BOY_NAMES);
  const [actionA, actionB] = rng.pick(WATER_ACTIONS);
  const before = rng.int(800, difficulty === 3 ? 2600 : 1800);
  const saved = rng.int(120, difficulty === 3 ? 700 : 450);
  const after = before - saved;
  const text = `בבית ספרה של כיתה ו׳ מדדו את צריכת המים בחודש אחד ומצאו כי נצרכו ${before} קוב מים. ${child} וחבריו הציעו שינויים: הם ${actionA}, ו${actionB}. בחודש שלאחר מכן נמדדה צריכה של ${after} קוב מים בלבד. הפער בין החודשים עמד על ${saved} קוב מים. התלמידים הסיקו כי השינויים תרמו לחיסכון ניכר, אך הוסיפו כי יש להמשיך ולמדוד גם בחודשים הבאים.`;
  const savedWrongs = [saved + 40, saved - 40 > 0 ? saved - 40 : saved + 80, after].filter((n) => n !== saved).map(String);
  return {
    title: `פרויקט החיסכון במים של ${child}`,
    text,
    questions: [
      readingQuestion(rng, difficulty, 'מהו הנושא העיקרי של הקטע?', 'פרויקט חיסכון במים בבית הספר בעקבות מדידה והשוואה', ['תיאור של יום גשום במיוחד', 'היסטוריה של בניית סכרים', 'סיפור על שחייה בבריכה'], 'הקטע מתאר מדידה, שינויים וחיסכון במים.'),
      readingQuestion(rng, difficulty, 'מה נמדד בחודש הראשון?', `צריכת המים בבית הספר, שעמדה על ${before} קוב`, pickOthers(rng, [`צריכת המים בבית הספר, שעמדה על ${before + 200} קוב`, `כמות הגשם בחצר, שעמדה על ${before} מילימטרים`, 'גובה התלמידים בכיתה'], `צריכת המים בבית הספר, שעמדה על ${before} קוב`), `בחודש הראשון נצרכו ${before} קוב מים.`),
      readingQuestion(rng, difficulty, 'איזו פעולה בוצעה במסגרת הפרויקט?', actionA, pickOthers(rng, WATER_ACTIONS.flatMap((a) => a), actionA), `במסגרת הפרויקט ${actionA}.`),
      readingQuestion(rng, difficulty, 'בכמה קוב מים חסכו בחודש השני?', String(saved), savedWrongs, `הפער בין ${before} ל־${after} הוא ${saved} קוב.`),
      readingQuestion(rng, difficulty, 'איזו הסתייגות הוסיפו התלמידים למסקנתם?', 'יש להמשיך ולמדוד גם בחודשים הבאים', ['אין צורך עוד במים בבית הספר', 'השינויים לא חסכו דבר', 'המדידה הראשונה הייתה שגויה'], 'התלמידים ביקשו להמשיך במדידה כדי לאמת את החיסכון לאורך זמן.'),
    ],
  };
}

function weatherPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const child = rng.pick(BOY_NAMES);
  const place = rng.pick(WEATHER_PLACES);
  const month = rng.pick(WEATHER_MONTHS);
  const rainyDay = rng.pick(['ביום שני', 'ביום שלישי', 'ביום רביעי', 'ביום חמישי', 'ביום שישי']);
  const rain = rng.int(8, difficulty === 3 ? 42 : 28);
  const days = rng.int(5, 7);
  const text = `תחנת מזג האוויר של בית הספר ${place} הופעלה על ידי תלמידי כיתה ו׳, ובראשם ${child}. ${month} נמדדו בכל בוקר באותה שעה כמות הגשם והטמפרטורה. במשך ${days} ימים רשמו התלמידים את הנתונים בגרף. ${rainyDay} ירדו ${rain} מילימטרים של גשם, יותר מבכל יום אחר באותו שבוע. מן הגרף למדו התלמידים כי הגשם אינו מתחלק שווה בשווה בין הימים, וכי שבוע גשום אחד אינו מעיד על כל החודש.`;
  return {
    title: `תחנת מזג האוויר של ${child}`,
    text,
    questions: [
      readingQuestion(rng, difficulty, 'מהו הנושא העיקרי של הקטע?', 'מדידות מזג אוויר שבועיות ומה שלומדים מהשוואתן', ['היסטוריה של המצאת המדחום', 'תיאור של סופה אחת בחוף הים', 'הוראות להפעלת תחנת רדיו'], 'הקטע מתאר מדידות יומיומיות והסקת מסקנות מהגרף.'),
      readingQuestion(rng, difficulty, 'אילו נתונים נמדדו בכל בוקר?', 'כמות הגשם והטמפרטורה', ['מהירות הרוח בלבד', 'גובה העננים', 'לחץ האוויר בים'], 'בכל בוקר נמדדו כמות הגשם והטמפרטורה.'),
      readingQuestion(rng, difficulty, 'מדוע נמדדו הנתונים באותה שעה בכל יום?', 'כדי שהמדידות יהיו ניתנות להשוואה', ['כי אז השמש חזקה ביותר', 'כדי לסיים מוקדם', 'כי התלמידים מגיעים אז לבית הספר בלבד'], 'מדידה בשעה קבועה מאפשרת השוואה הוגנת בין הימים.'),
      readingQuestion(rng, difficulty, 'מה למדו מן הגרף?', 'הגשם אינו מתחלק שווה בשווה בין הימים', ['כל יום גשום באותה מידה', 'שבוע גשום מעיד על החודש כולו', 'הטמפרטורה יורדת בכל שבוע'], 'הנתונים מראים חלוקה לא שווה של הגשם בין ימי השבוע.'),
      readingQuestion(rng, difficulty, 'כמה מילימטרים ירדו ביום הגשום ביותר?', String(rain), [rain + 5, rain - 3 > 0 ? rain - 3 : rain + 8, rain * 2].filter((n) => n !== rain).map(String), `${rainyDay} ירדו ${rain} מילימטרים.`),
    ],
  };
}

const FAMILIES = [expeditionPassage, experimentPassage, budgetPassage, observatoryPassage, waterPassage, weatherPassage];

export function generateReadingPassage(rng: Rng, difficulty: Difficulty): GeneratedReading {
  const family = rng.pick(FAMILIES);
  return family(rng, difficulty);
}

/**
 * §31 extra sentence-completion frames, used ONLY by the age-mapped
 * pools added in §31 (the original frames are exhausted). Kept in a
 * separate list/function so the pre-existing generation sequence —
 * and therefore every existing question — is unchanged.
 */
const EXTRA_SENTENCE_FRAMES: { stem: string; correct: string; wrongs: string[]; explanation: string }[] = [
  { stem: '{name} הלך לספרייה כדי □ ספר חדש.', correct: 'לשאול', wrongs: ['למכור', 'לאכול', 'לשתות'], explanation: 'בספרייה שואלים ספרים לקריאה.' },
  { stem: 'הגשם □ בערב, ולכן הכבישים רטובים.', correct: 'ירד', wrongs: ['נמס', 'עלה', 'התאדה'], explanation: 'גשם שיורד מרטיב את הכבישים.' },
  { stem: '{name} שם את המפתח □, כדי שלא יאבד.', correct: 'בכיס', wrongs: ['על הגג', 'במים', 'מתחת לאדמה'], explanation: 'שומרים חפץ קטן בכיס כדי שלא יאבד.' },
  { stem: 'הספר היה □, ולכן כולם רצו לקרוא אותו.', correct: 'מרתק', wrongs: ['משעמם', 'קצר מדי', 'מחוק'], explanation: 'ספר מרתק מושך קוראים.' },
  { stem: '{name} התאמן בכל יום, ובסוף □ בתחרות.', correct: 'ניצח', wrongs: ['ויתר', 'נרדם', 'שכח להגיע'], explanation: 'אימון יומיומי מביא להצלחה בתחרות.' },
  { stem: 'החלב היה □, ולכן שפכנו אותו לכיור.', correct: 'מקולקל', wrongs: ['קר', 'טרי', 'מתוק'], explanation: 'חלב מקולקל אינו ראוי לשתייה.' },
  { stem: '{name} קרא את ההוראות □ לפני שהתחיל להרכיב.', correct: 'בקפידה', wrongs: ['בחיפזון', 'בעצימת עיניים', 'בקול רם'], explanation: 'קוראים הוראות בקפידה לפני ההרכבה.' },
  { stem: 'העץ היה □ מאוד, ולכן רק מבוגר יכול היה לטפס עליו.', correct: 'גבוה', wrongs: ['נמוך', 'שביר', 'ריק'], explanation: 'עץ גבוה קשה לטיפוס לילדים.' },
  { stem: '{name} שמר את הפירורים □, כדי שהציפורים יבואו.', correct: 'בחצר', wrongs: ['במקרר', 'בתוך הספר', 'על השולחן בפנים'], explanation: 'מפוררים פירורים בחצר כדי להאכיל ציפורים.' },
  { stem: 'השאלה הייתה □, ולכן אף תלמיד לא ידע לענות.', correct: 'קשה', wrongs: ['פשוטה', 'קצרה', 'כתובה'], explanation: 'שאלה קשה אינה נענית בקלות.' },
  { stem: '{name} כיבה את האור ו□ לישון.', correct: 'הלך', wrongs: ['קם', 'רץ', 'בישל'], explanation: 'מכבים את האור והולכים לישון.' },
  { stem: 'הדבק לא החזיק, ולכן החלקים □ זה מזה.', correct: 'נפרדו', wrongs: ['נדבקו', 'התחברו', 'נעלמו'], explanation: 'דבק חלש אינו מחזיק חלקים יחד.' },
  { stem: '{name} חיפש את המשקפיים בכל החדר, אך לא □ אותם.', correct: 'מצא', wrongs: ['ראה', 'שמע', 'הריח'], explanation: 'חיפוש שלא צלח משמעו שלא נמצאו.' },
  { stem: 'המים בבריכה היו □, ולכן הילדים לא רצו לשחות.', correct: 'קפואים כמעט', wrongs: ['חמימים', 'צלולים', 'רדודים'], explanation: 'מים קרים מדי אינם מתאימים לשחייה.' },
  { stem: '{name} כתב את התשובה בעיפרון, כדי שיוכל □ אותה.', correct: 'למחוק', wrongs: ['לקרוע', 'לאכול', 'לשבור'], explanation: 'כותבים בעיפרון כדי שאפשר יהיה למחוק.' },
  { stem: 'הרוח הייתה חזקה, ולכן העלים □ על המדרכה.', correct: 'עפו', wrongs: ['נחו', 'נדבקו', 'גדלו'], explanation: 'רוח חזקה מעיפה עלים.' },
  { stem: '{name} הלך לרופא כי כאבה לו □.', correct: 'הבטן', wrongs: ['הנעל', 'הכיסא', 'הספר'], explanation: 'הולכים לרופא כשהגוף כואב.' },
  { stem: 'המכונית נעצרה כי נגמר לה □.', correct: 'הדלק', wrongs: ['הצבע', 'המושב', 'המים'], explanation: 'מכונית נוסעת על דלק, וכשהוא נגמר היא נעצרת.' },
  { stem: '{name} שם את התיק □, כדי שיהיה קרוב אליו.', correct: 'ליד השולחן', wrongs: ['על הגג', 'בתוך המקרר', 'מתחת למים'], explanation: 'שמים את התיק ליד השולחן כשצריכים אותו קרוב.' },
  { stem: '{name} אכל את המרק □, כי עדיין היה חם.', correct: 'לאט', wrongs: ['בבת אחת', 'בידיים', 'בלי כפית'], explanation: 'מרק חם אוכלים לאט.' },
  { stem: 'הילדים □ את הכדור במגרש עד הערב.', correct: 'בעטו', wrongs: ['שתו', 'קראו', 'לבשו'], explanation: 'בועטים בכדור במגרש.' },
  { stem: '{name} הלך לישון מוקדם כי היה □.', correct: 'עייף', wrongs: ['רעב', 'גבוה', 'לבוש'], explanation: 'הולכים לישון מוקדם כשעייפים.' },
  { stem: '{name} פתח את הספר ב□ הראשון.', correct: 'בעמוד', wrongs: ['בשיער', 'בכיס', 'בענן'], explanation: 'פותחים ספר בעמוד הראשון.' },
  { stem: 'הצמח צריך □ כדי לגדול.', correct: 'מים ואור שמש', wrongs: ['ממתקים', 'צעצועים', 'רעש'], explanation: 'צמחים גדלים עם מים ואור שמש.' },
  { stem: '{name} ניקה את החדר ו□ את החלון.', correct: 'פתח', wrongs: ['שבר', 'צבע בכחול', 'נעל מבחוץ'], explanation: 'מנקים חדר ופותחים חלון לאוורור.' },
  { stem: '{name} רץ ל□ כדי לתפוס את האוטובוס.', correct: 'התחנה', wrongs: ['המקרר', 'המיטה', 'הארון'], explanation: 'רצים לתחנה כדי לתפוס אוטובוס.' },
];

const EXTRA_NAMES = ['אבי', 'גיא', 'רון', 'טל', 'עידו', 'שחר', 'ליאור', 'איתן'];

/**
 * §54 gifted verbal items: vocabulary + idioms from the gifted-only
 * pairs in generators.ts (solver-verified via the merged tables in
 * solvers.ts). Used only by the מבחן מחוננים library.
 */
export function generateVerbalGifted(rng: Rng, difficulty: Difficulty): RawQuestion {
  if (rng.chance(0.3)) {
    const [idiom, meaning, wrongs] = rng.pick(GIFTED_IDIOM_PAIRS);
    const opts = makeOpts(rng, meaning, wrongs);
    return {
      topicId: 'verbal',
      difficulty,
      stem: `מהי משמעות הביטוי "${idiom}"?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: `הביטוי "${idiom}" פירושו: ${meaning}.`,
      relationLabel: 'משמעות ביטוי',
    };
  }
  const synonym = rng.chance(0.5);
  const pairs = synonym ? GIFTED_SYNONYM_PAIRS : GIFTED_ANTONYM_PAIRS;
  const pair = rng.pick(pairs);
  const flip = rng.chance(0.5);
  const word = flip ? pair[1] : pair[0];
  const answer = flip ? pair[0] : pair[1];
  const pool = [
    ...SYNONYM_PAIRS,
    ...ANTONYM_PAIRS,
    ...GIFTED_SYNONYM_PAIRS,
    ...GIFTED_ANTONYM_PAIRS,
  ]
    .map((p) => p[1])
    .filter((w) => w !== answer && w !== word);
  const distractors = rng.shuffle([...new Set(pool)]).slice(0, 3);
  const opts = makeOpts(rng, answer, distractors);
  return {
    topicId: 'verbal',
    difficulty,
    stem: synonym ? `מהי המילה הנרדפת ל־${word}?` : `מהי המילה ההפוכה ל־${word}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: synonym
      ? `המילה ${answer} היא נרדפת ל־${word}, כלומר משמעותה דומה.`
      : `המילה ${answer} היא ההפך מ־${word}, כלומר משמעותה מנוגדת.`,
    relationLabel: synonym ? 'מילה נרדפת' : 'מילה הפוכה',
  };
}

export function generateSentenceExtra(rng: Rng, difficulty: Difficulty): RawQuestion {
  const frame = rng.pick(EXTRA_SENTENCE_FRAMES);
  const name = rng.pick([...BOY_NAMES, ...EXTRA_NAMES]);
  const stem = frame.stem.replace('{name}', name);
  const opts = makeOpts(rng, frame.correct, frame.wrongs);
  return {
    topicId: 'sentences',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: frame.explanation,
    relationLabel: 'השלמת משפט',
  };
}
