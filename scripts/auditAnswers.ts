import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  flaggedQuestionIds,
  passageById,
  questions,
  removedEnglishQuestionIds,
  section51HiddenItems,
} from '../src/data/content';
import { videoWorkedQuestions } from '../src/data/videos';
import { auditQuestion } from '../src/lib/audit';
import type { AuditVerdict } from '../src/lib/audit';
import type { Passage } from '../src/types';

/**
 * Runs the §25 answer audit over every question (sheets, exams) and every
 * video worked example. Writes:
 *  - reports/answer-audit.md  (summary + verdict counts)
 *  - reports/repair-queue.md  (MALFORMED + UNDERSPECIFIED + CONTRADICTORY, for repair,
 *    plus §41 REMOVED-BY-OWNER-RULE English items)
 *
 * Nothing is ever deleted: non-VALID questions stay in the source data,
 * are hidden from the children's library by the content builder, and wait
 * here for author repair (§34). Exit code 1 only when CONTRADICTORY exist.
 */

interface AuditRow {
  source: string;
  id: string;
  topicId: string;
  solver: string;
  verdict: AuditVerdict;
  problems: string[];
  possibleAnswers?: string[];
}

const rows: AuditRow[] = [];
const sourceCountBefore = questions.length;

// §41.3: removed English items are not counted by the answer/difficulty
// audits; they are listed separately in the repair queue.
const removedEnglishRows: AuditRow[] = [];

for (const question of questions) {
  if (removedEnglishQuestionIds.has(question.id) || question.removedByOwnerRule) {
    removedEnglishRows.push({
      source: 'שאלה',
      id: question.id,
      topicId: question.topicId,
      solver: 'removed-by-owner-rule',
      verdict: 'VALID',
      problems: ['REMOVED-BY-OWNER-RULE (§41): English content removed from display; kept in source data'],
    });
    continue;
  }
  const passage = question.passageId ? passageById.get(question.passageId) : undefined;
  const outcome = auditQuestion(question, passage);
  rows.push({
    source: 'שאלה',
    id: question.id,
    topicId: question.topicId,
    solver: outcome.solver,
    verdict: outcome.verdict,
    problems: outcome.problems,
    possibleAnswers: outcome.possibleAnswers,
  });
}

for (const { videoId, question, passageText } of videoWorkedQuestions) {
  const passage: Passage | undefined = question.passageId
    ? passageById.get(question.passageId)
    : passageText
      ? { id: `video-passage-${videoId}`, title: '', text: passageText }
      : undefined;
  const outcome = auditQuestion(question, passage);
  rows.push({
    source: 'סרטון',
    id: videoId,
    topicId: question.topicId,
    solver: outcome.solver,
    verdict: outcome.verdict,
    problems: outcome.problems,
    possibleAnswers: outcome.possibleAnswers,
  });
}

const valid = rows.filter((r) => r.verdict === 'VALID');
const underspecified = rows.filter((r) => r.verdict === 'UNDERSPECIFIED');
const contradictory = rows.filter((r) => r.verdict === 'CONTRADICTORY');
const malformed = rows.filter((r) => r.verdict === 'MALFORMED');
const solverCounts = new Map<string, number>();
for (const row of rows) solverCounts.set(row.solver, (solverCounts.get(row.solver) ?? 0) + 1);

const hiddenNote = flaggedQuestionIds.size > 0
  ? `מתוכן ${flaggedQuestionIds.size} שאלות מוסתרות מהספרייה (נשארות בנתוני המקור).`
  : 'אין שאלות מוסתרות מהספרייה.';

const summary: string[] = [
  '# דוח ביקורת תשובות (§18 כפי שתוקן ב־§25)',
  '',
  `נבדקו ${rows.length} פריטים: ${questions.length} שאלות (דפי חזרה ומבחנים) ו־${videoWorkedQuestions.length} דוגמאות מסרטונים.`,
  '',
  `- VALID: ${valid.length}`,
  `- UNDERSPECIFIED: ${underspecified.length} (בתור תיקון, מוסתרות מהספרייה, לא נמחקו)`,
  `- CONTRADICTORY: ${contradictory.length} (שגיאה אמיתית, תיקון בעדיפות גבוהה)`,
  `- MALFORMED: ${malformed.length} (§34; מוסתרות מהספרייה, ממתינות לתיקון הכותב)`,
  `- REMOVED-BY-OWNER-RULE: ${removedEnglishRows.length} (§41; אנגלית הוסרה מהתצוגה, נשארת במקור)`,
  `- ${hiddenNote}`,
  '',
  '## פירוט לפי סולבר',
  '',
  '| סולבר | מספר פריטים |',
  '| --- | --- |',
  ...[...solverCounts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([solver, count]) => `| ${solver} | ${count} |`),
  '',
  '## כשלים סותרים (CONTRADICTORY)',
  '',
];
if (contradictory.length === 0) {
  summary.push('אין כשלים סותרים.');
} else {
  for (const failure of contradictory) {
    summary.push(
      `- ${failure.source} ${failure.id} (${failure.topicId}, ${failure.solver}): ${failure.problems.join('; ')}`,
    );
  }
}
summary.push(
  '',
  '## §51.3 — חישוב מחדש של הפריטים המסומנים ב־exam-a-1 (שאלות 61–63 בצילום הבעלים)',
  '',
  '- שאלה 61: "כמה זה 3 − 3 × 3?" — הערך המחושב (arithmetic-expression): 3 − 9 = −6. האפשרויות שנרשמו (9, 6, 12, 7) אינן כוללות −6, ולכן הפריט כמנוסח סותר (CONTRADICTORY) ומוסתר. הערת בנק: הגזע השמור של q-61 הוא "כמה זה 3 × 3 − 3?" שערכו 6 — הביטוי השמור הוא מקור האמת (§50.3), אך q-61 מוסתרת בכל מקרה לפי §51.2 (רמה 1) והוחלפה.',
  '- שאלה 62: "כמה זה 1000 + 884?" — הערך המחושב: 1884. האפשרויות (1894, 1885, 1884, 1883) כוללות את 1884 בדיוק פעם אחת; המפתח המקורי 1884 נכון. הפריט מוסתר לפי §51.2 (פעולה אחת, רמה 1) והוחלף.',
  '- שאלה 63: "מהי התוצאה של 20 + 11?" — הערך המחושב: 31. האפשרויות (32, 30, 41, 31) כוללות את 31 בדיוק פעם אחת; המפתח המקורי 31 נכון. הפריט מוסתר לפי §51.2 (פעולה אחת) והוחלף.',
  `- פריטי §51 שהוסתרו ממבחני גילאי 12–14 (נשמרים בבנק, מופיעים בתור התיקון): ${section51HiddenItems.length}.`,
  '- שאלה 73 של exam-a-1 (§52): כמנוסחת בצילום ("× 9 □ + 49 = 13", אפשרויות 8, 4, 14, 5) אין פתרון מתאים: קריאה □ × 9 + 49 = 13 נותנת □ = −4, וקריאה □ × 9 = 13 + 49 נותנת □ = 62/9 — אף אחת אינה בין האפשרויות. MALFORMED + CONTRADICTORY כמנוסח; מוסתר והוחלף, נשמר בבנק ורשום בתור התיקון (§52).',
  '',
);

// Repair queue: CONTRADICTORY first (high priority), then MALFORMED (§34), then UNDERSPECIFIED.
const queue: string[] = [
  '# תור תיקון (§25, §34)',
  '',
  'שאלות לא־תקפות אינן נמחקות. הן נשארות בנתוני המקור, מוסתרות מהספרייה,',
  'וממתינות לתיקון הכותב: חסר תקין, הוספת תנאי או שינוי ניסוח — ואז ביקורת חוזרת.',
  'מחיקה מותרת רק אם הבעלים מסמן שאלה כמוסרת כאן.',
  '',
  `סיכום: ${contradictory.length} סותרות מהאודיט (עדיפות גבוהה) + 2 סותרות מאומתות לפי §48.1, ${malformed.length} פגומות מבנית (MALFORMED), ${underspecified.length} לא־מוגדרות במלואן, ${removedEnglishRows.length} הוסרו לפי כלל הבעלים (REMOVED-BY-OWNER-RULE, §41), ${section51HiddenItems.length} הוסתרו לפי §51 (רמה נמוכה מדי לגילאי 12–14 או פעולה אחת).`,
  '',
  '## CONTRADICTORY — תיקון בדחיפות',
  '',
];
if (contradictory.length === 0) {
  queue.push('אין שאלות סותרות.');
} else {
  for (const item of contradictory) {
    queue.push(
      `- [ ] ${item.source} ${item.id} (${item.topicId}, ${item.solver})\n  - סיבה: ${item.problems.join('; ')}`,
    );
  }
}
// §48.5: the two CONFIRMED-contradictory stems from §48.1 (as worded
// there: "3 − 8 × 3" and "7 − 7 × 7" with the listed options) — the
// bank originals were already replaced in exam-a-1 by §48 repair and
// stay hidden; listed here with their correct values per §48.1.
queue.push('', '## CONTRADICTORY (§48.1) — מבחן exam-a-1 שאלות 44–45', '');
queue.push(
  '- [ ] שאלה q-44 (arithmetic, arithmetic-expression)\n  - סיבה: CONTRADICTORY (§48.1): "כמה זה 3 − 8 × 3?" הערך הנכון הוא 3 − 24 = −21; האפשרויות שנרשמו (21, 27, 22, 24) אינן כוללות −21. מוסתרת מ־exam-a-1, נשארת בבנק.',
);
queue.push(
  '- [ ] שאלה q-45 (arithmetic, arithmetic-expression)\n  - סיבה: CONTRADICTORY (§48.1): "כמה זה 7 − 7 × 7?" הערך הנכון הוא 7 − 49 = −42; אפשרות ב (42) היא טעות סימן והאפשרויות אינן כוללות −42. מוסתרת מ־exam-a-1, נשארת בבנק.',
);
// §51.2: items hidden from ages 12–14 exams for being below level 2 or
// single-operation arithmetic. They stay in the source bank (§25) and
// were replaced same-chapter at level 2–3, solver-checked.
queue.push(
  '',
  `## §51 — רמה נמוכה מדי לגילאי 12–14 (${section51HiddenItems.length} פריטים; נשמרים בבנק, לא נמחקו)`,
  '',
);
for (const hidden of section51HiddenItems) {
  queue.push(
    `- [ ] שאלה ${hidden.oldQuestionId} ← הוחלפה ב־${hidden.newQuestionId}\n  - סיבה: ${hidden.reason}`,
  );
}
// §52.2: exam-a-1 question 73 as worded in the owner screenshot. The
// bank's stored stem ("9 × □ + 13 = 49", answer 4) is parseable, but
// the item as worded in §52 is MALFORMED: neither common reading
// produces one of the options (8, 4, 14, 5). Hidden and replaced in
// exam-a-1 (kept in the bank), per the §48.1 precedent. The §52.3
// scan (operator-led or repeated-placeholder equations) runs in the
// builder and the §52 validator; no other exam item matches it.
queue.push(
  '',
  '## MALFORMED (§52) — שאלה 73 של exam-a-1',
  '',
  '- [ ] שאלה q-73 (arithmetic, placeholder-equation)\n  - סיבה: MALFORMED (§52): "מהו המספר החסר? × 9 □ + 49 = 13" — האופרטור × מופיע לפני ה־□ ואין לו אופרנד שמאלי. קריאה 1: □ × 9 + 49 = 13 ← □ = −4 (אינו בין האפשרויות 8, 4, 14, 5). קריאה 2: □ × 9 = 13 + 49 ← □ = 62/9 (אינו מספר שלם ואינו בין האפשרויות). אין אפשרות נכונה תחת אף קריאה; הפריט מוסתר מ־exam-a-1 והוחלף בפריט מאותו פרק ברמה 2–3, נשאר בבנק. הערה: הגזע השמור בבנק הוא "9 × □ + 13 = 49" (פתרון 4) — ההסתרה היא לפריט כמנוסח ב־§52, לפי תקדים §48.1.',
);
queue.push('', '## MALFORMED — פגום מבנית (אין חסר נראה לעין או חוסר התאמה לשאלה)', '');
if (malformed.length === 0) {
  queue.push('אין שאלות פגומות מבנית.');
} else {
  for (const item of malformed) {
    queue.push(
      `- [ ] ${item.source} ${item.id} (${item.topicId}, ${item.solver})\n  - סיבה: ${item.problems.join('; ')}`,
    );
  }
}
queue.push(
  '',
  '## REMOVED-BY-OWNER-RULE — אנגלית שהוסרה לפי §41 (נשמרת במקור, לא מוצגת בשום מקום)',
  '',
);
if (removedEnglishRows.length === 0) {
  queue.push('אין פריטי אנגלית שהוסרו.');
} else {
  for (const item of removedEnglishRows) {
    queue.push(
      `- [ ] ${item.source} ${item.id} (${item.topicId}, ${item.solver})\n  - סיבה: ${item.problems.join('; ')}`,
    );
  }
}
queue.push('', '## UNDERSPECIFIED — דורש תנאי נוסף', '');
if (underspecified.length === 0) {
  queue.push('אין שאלות לא־מוגדרות במלואן.');
} else {
  for (const item of underspecified) {
    const possible = item.possibleAnswers?.length
      ? `\n  - תשובות אפשריות: ${item.possibleAnswers.join(', ')}`
      : '';
    queue.push(
      `- [ ] ${item.source} ${item.id} (${item.topicId}, ${item.solver})\n  - סיבה: ${item.problems.join('; ')}${possible}`,
    );
  }
}
queue.push('');

const outDir = join(process.cwd(), 'reports');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'answer-audit.md'), summary.join('\n'), 'utf8');
writeFileSync(join(outDir, 'repair-queue.md'), queue.join('\n'), 'utf8');

if (questions.length !== sourceCountBefore) {
  console.error('AUDIT ERROR: question count changed during the audit (deletion bug)');
  process.exit(1);
}

console.log(
  `AUDIT: ${rows.length} checked, ${valid.length} VALID, ${underspecified.length} UNDERSPECIFIED, ${contradictory.length} CONTRADICTORY, ${malformed.length} MALFORMED -> reports/answer-audit.md, reports/repair-queue.md`,
);
if (contradictory.length > 0) {
  for (const failure of contradictory.slice(0, 40)) {
    console.error(` - ${failure.source} ${failure.id}: ${failure.problems.join('; ')}`);
  }
  process.exit(1);
}
