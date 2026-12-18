import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flaggedQuestionIds, passageById, questions, quizzes } from '../src/data/content';
import { AGE_GROUPS, AGE_MAPPINGS, getAgeMapping } from '../src/config/ages';
import { auditQuestion } from '../src/lib/audit';
import { containsDisallowedLatin } from '../src/lib/latinText';

describe('§31 age selector and mapping', () => {
  it('dropdown values are exactly 7-8, 9, 10, 11, 12, 13, 14', () => {
    expect([...AGE_GROUPS]).toEqual(['7-8', '9', '10', '11', '12', '13', '14']);
    for (const file of ['src/auth/ProfileSetup.tsx', 'src/auth/ProfilePanel.tsx']) {
      const text = readFileSync(join(process.cwd(), file), 'utf8');
      expect(text).toContain('AGE_GROUPS');
    }
  });

  it('every age group maps to ≥15 review sheets and ≥3 exams of exactly 100 questions', () => {
    expect(AGE_MAPPINGS.map((m) => m.ageGroup)).toEqual([...AGE_GROUPS]);
    for (const mapping of AGE_MAPPINGS) {
      const sheets = quizzes.filter(
        (q) => q.kind === 'review' && mapping.tracks.includes(q.track),
      );
      const exams = quizzes.filter(
        (q) => q.kind === 'exam' && mapping.tracks.includes(q.track),
      );
      expect(sheets.length, `age ${mapping.ageGroup} sheets`).toBeGreaterThanOrEqual(15);
      expect(exams.length, `age ${mapping.ageGroup} exams`).toBeGreaterThanOrEqual(3);
      for (const exam of exams) expect(exam.questionIds.length).toBe(100);
    }
  });

  it('English chapter appears only for age 14 (grade 8+)', () => {
    expect(getAgeMapping('14')?.includeEnglish).toBe(true);
    expect(getAgeMapping('14')?.chapters).toContain('english');
    expect(getAgeMapping('9')?.includeEnglish).toBe(false);
    expect(getAgeMapping('9')?.chapters).not.toContain('english');
    const byId = new Map(questions.map((q) => [q.id, q]));
    for (const quiz of quizzes) {
      const hasEnglish = quiz.questionIds.some(
        (id) => byId.get(id)?.topicId === 'english',
      );
      if (hasEnglish) expect(quiz.track).toBe('grades-7-9-en');
    }
  });
});

describe('§31.5 no question is deleted because of letters or ambiguity', () => {
  it('a one-equation A + B question is kept (UNDERSPECIFIED) and listed for repair', () => {
    const candidates = questions.filter(
      (q) =>
        /[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(q.stem) &&
        (q.stem.match(/=/g) ?? []).length === 1 &&
        !q.stem.includes('מכפלתם'),
    );
    expect(candidates.length).toBeGreaterThan(0);
    const q = candidates[0];
    const outcome = auditQuestion(q, q.passageId ? passageById.get(q.passageId) : undefined);
    expect(outcome.verdict).toBe('UNDERSPECIFIED');
    // Kept in the bank (never deleted):
    expect(questions.some((x) => x.id === q.id)).toBe(true);
    expect(flaggedQuestionIds.has(q.id)).toBe(true);
    // Listed in the repair queue with a suggested second condition:
    const queue = readFileSync(join(process.cwd(), 'reports', 'repair-queue.md'), 'utf8');
    expect(queue).toContain(q.id);
  });

  it('a two-condition variable question returns exactly one answer and is VALID', () => {
    const q = questions.find(
      (x) =>
        /[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(x.stem) &&
        (x.stem.includes('−') || x.stem.includes('מכפלתם')),
    );
    expect(q).toBeTruthy();
    const outcome = auditQuestion(q!);
    expect(outcome.verdict).toBe('VALID');
    expect(outcome.validIndices).toEqual([q!.correctIndex]);
  });

  it('the audit never deletes: every flagged question remains in the bank', () => {
    expect(flaggedQuestionIds.size).toBeGreaterThan(0);
    const ids = new Set(questions.map((q) => q.id));
    for (const id of flaggedQuestionIds) expect(ids.has(id)).toBe(true);
  });
});

describe('§31.4 corrected Latin-letter rule', () => {
  it('single-letter math variables are allowed', () => {
    expect(containsDisallowedLatin('נתון: A + B = 10. מה הערך של A?')).toBe(false);
    expect(containsDisallowedLatin('מה הערך של x? x + 3 = 10')).toBe(false);
  });

  it('other Latin in Hebrew exam text is disallowed', () => {
    expect(containsDisallowedLatin('מהו ה-book האהוב?')).toBe(true);
    expect(containsDisallowedLatin('hello world')).toBe(true);
  });
});
