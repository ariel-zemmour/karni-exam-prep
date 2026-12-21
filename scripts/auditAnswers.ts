import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  flaggedQuestionIds,
  passageById,
  questions,
  removedEnglishQuestionIds,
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
summary.push('');

// Repair queue: CONTRADICTORY first (high priority), then MALFORMED (§34), then UNDERSPECIFIED.
const queue: string[] = [
  '# תור תיקון (§25, §34)',
  '',
  'שאלות לא־תקפות אינן נמחקות. הן נשארות בנתוני המקור, מוסתרות מהספרייה,',
  'וממתינות לתיקון הכותב: חסר תקין, הוספת תנאי או שינוי ניסוח — ואז ביקורת חוזרת.',
  'מחיקה מותרת רק אם הבעלים מסמן שאלה כמוסרת כאן.',
  '',
  `סיכום: ${contradictory.length} סותרות (עדיפות גבוהה), ${malformed.length} פגומות מבנית (MALFORMED), ${underspecified.length} לא־מוגדרות במלואן, ${removedEnglishRows.length} הוסרו לפי כלל הבעלים (REMOVED-BY-OWNER-RULE, §41).`,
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
