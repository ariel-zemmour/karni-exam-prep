/**
 * §31 English chapter item bank (original sentences written for this
 * site). Shared by the generator (src/lib/generators.ts) and the
 * independent solver (src/lib/solvers.ts): the solver looks the
 * sentence up here instead of trusting the marked key.
 */
export interface EnglishEntry {
  en: string;
  he: string;
}

export const ENGLISH_BANK: EnglishEntry[] = [
  { en: 'The cat sits on the mat.', he: 'החתול יושב על המחצלת.' },
  { en: 'She reads a book every evening.', he: 'היא קוראת ספר בכל ערב.' },
  { en: 'The sun rises in the east.', he: 'השמש זורחת במזרח.' },
  { en: 'We play football after school.', he: 'אנחנו משחקים כדורגל אחרי בית הספר.' },
  { en: 'The bird flies over the garden.', he: 'הציפור עפה מעל הגן.' },
  { en: 'He drinks a glass of water.', he: 'הוא שותה כוס מים.' },
  { en: 'The train arrives at noon.', he: 'הרכבת מגיעה בצהריים.' },
  { en: 'They sing songs together.', he: 'הם שרים שירים יחד.' },
  { en: 'The dog runs in the park.', he: 'הכלב רץ בפארק.' },
  { en: 'She writes a letter to her friend.', he: 'היא כותבת מכתב לחברה שלה.' },
  { en: 'The water in the lake is cold.', he: 'המים באגם קרים.' },
  { en: 'We watch the stars at night.', he: 'אנחנו צופים בכוכבים בלילה.' },
  { en: 'The shop opens at nine o’clock.', he: 'החנות נפתחת בתשע.' },
  { en: 'He rides his bicycle to school.', he: 'הוא רוכב על האופניים שלו לבית הספר.' },
  { en: 'The children build a tower of blocks.', he: 'הילדים בונים מגדל מקוביות.' },
  { en: 'She puts the flowers in a vase.', he: 'היא שמה את הפרחים באגרטל.' },
  { en: 'The wind blows the leaves away.', he: 'הרוח נושאת את העלים.' },
  { en: 'We eat breakfast together.', he: 'אנחנו אוכלים ארוחת בוקר יחד.' },
  { en: 'The fish swims in the river.', he: 'הדג שוחה בנהר.' },
  { en: 'He opens the window.', he: 'הוא פותח את החלון.' },
  { en: 'The baby sleeps in her bed.', he: 'התינוקת ישנה במיטה שלה.' },
  { en: 'They plant trees in the spring.', he: 'הם שותלים עצים באביב.' },
  { en: 'The clock shows three o’clock.', he: 'השעון מראה שלוש.' },
  { en: 'She draws a picture of a house.', he: 'היא מציירת ציור של בית.' },
];

// Compositional extension (§31): original simple sentences built from
// subject/verb/object parts (masculine agreement in Hebrew), so the
// bank is large enough for the age-14 exams and sheets.
const COMBO_SUBJECTS: [string, string][] = [
  ['cat', 'החתול'],
  ['dog', 'הכלב'],
  ['duck', 'הברווז'],
  ['boy', 'הילד'],
  ['teacher', 'המורה'],
  ['baby', 'התינוק'],
  ['fish', 'הדג'],
  ['horse', 'הסוס'],
];
const COMBO_VERBS: [string, string][] = [
  ['eats', 'אוכל את'],
  ['sees', 'רואה את'],
  ['loves', 'אוהב את'],
  ['chases', 'רודף אחרי'],
  ['finds', 'מוצא את'],
  ['carries', 'נושא את'],
  ['watches', 'צופה ב'],
  ['touches', 'נוגע ב'],
];
const COMBO_OBJECTS: [string, string][] = [
  ['ball', 'הכדור'],
  ['book', 'הספר'],
  ['flower', 'הפרח'],
  ['mouse', 'העכבר'],
  ['apple', 'התפוח'],
  ['stone', 'האבן'],
  ['hat', 'הכובע'],
];

{
  const seen = new Set(ENGLISH_BANK.map((e) => e.en));
  let idx = 0;
  while (ENGLISH_BANK.length < 84 && idx < 4096) {
    const [subjEn, subjHe] = COMBO_SUBJECTS[idx % COMBO_SUBJECTS.length];
    const [verbEn, verbHe] = COMBO_VERBS[(idx * 3 + 1) % COMBO_VERBS.length];
    const [objEn, objHe] = COMBO_OBJECTS[(idx * 5 + 2) % COMBO_OBJECTS.length];
    const en = `The ${subjEn} ${verbEn} the ${objEn}.`;
    if (!seen.has(en)) {
      seen.add(en);
      const heObject = verbHe.endsWith(' ב') ? `ב${objHe.slice(1)}` : objHe;
      const heVerb = verbHe.endsWith(' ב') ? verbHe.slice(0, -2) : verbHe;
      ENGLISH_BANK.push({ en, he: `${subjHe} ${heVerb} ${heObject}.` });
    }
    idx += 1;
  }
}

export function lookupEnglish(sentence: string): string | null {
  const normalized = sentence.replace(/\s+/g, ' ').trim();
  return ENGLISH_BANK.find((e) => e.en === normalized)?.he ?? null;
}
