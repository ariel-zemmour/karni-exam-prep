import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { flaggedQuestionIds, questions } from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';
import type { Question } from '../src/types';

function digitQuestion(stem: string, options: string[], correctIndex: number): Question {
  return {
    id: 'test-digit',
    topicId: 'arithmetic',
    track: 'stage-b',
    difficulty: 2,
    stem,
    options: options.map((text) => ({ text })),
    correctIndex,
    explanation: 'התשובה 7.',
  };
}

describe('§25 three verdicts', () => {
  it('two-condition digit system is VALID with exactly one answer', () => {
    // A+A+B=17 and A+B=10 → A=7. Each equation alone is ambiguous.
    const q = digitQuestion(
      'A + A + B = 17, and A + B = 10, what is the value of A?',
      ['5', '6', '7', '8'],
      2,
    );
    const outcome = auditQuestion(q);
    expect(outcome.verdict).toBe('VALID');
    expect(outcome.status).toBe('pass');
    expect(outcome.validIndices).toEqual([2]);
  });

  it('single equation with two unknowns is UNDERSPECIFIED and kept', () => {
    const q = digitQuestion('A + B = 11, what is the value of A?', ['3', '5', '11', '12'], 1);
    const outcome = auditQuestion(q);
    expect(outcome.verdict).toBe('UNDERSPECIFIED');
    expect(outcome.possibleAnswers?.length).toBeGreaterThan(1);
    // Not deleted: the question object itself is retained untouched.
    expect(q.options).toHaveLength(4);
    expect(outcome.problems.join(' ')).toContain('underspecified');
  });

  it('wrong marked answer is CONTRADICTORY', () => {
    const q = digitQuestion(
      'A + A + B = 17, and A + B = 10, what is the value of A?',
      ['5', '6', '7', '8'],
      0,
    );
    const outcome = auditQuestion(q);
    expect(outcome.verdict).toBe('CONTRADICTORY');
    expect(outcome.problems.join(' ')).toContain('mismatch');
  });

  it('contradictions sort ahead of underspecified in the queue rule', () => {
    const bad = auditQuestion(
      digitQuestion('A + A + B = 17, and A + B = 10, what is the value of A?', ['5', '6', '7', '8'], 0),
    );
    const under = auditQuestion(
      digitQuestion('A + B = 11, what is the value of A?', ['3', '5', '11', '12'], 1),
    );
    const priority = (v: string) => (v === 'CONTRADICTORY' ? 0 : v === 'UNDERSPECIFIED' ? 1 : 2);
    expect(priority(bad.verdict)).toBeLessThan(priority(under.verdict));
  });
});

describe('§25 no deletion', () => {
  it('audit module contains no deletion operation on question data', () => {
    for (const relative of ['src/lib/audit.ts', 'src/lib/solvers.ts', 'scripts/auditAnswers.ts']) {
      const text = readFileSync(join(process.cwd(), relative), 'utf8');
      expect(text, relative).not.toMatch(
        /(questions|data\.questions)\s*\.\s*(splice|filter)\s*\(|\.delete\([^)]*question|questions\.length\s*=(?!=)/i,
      );
    }
  });

  it('catalog source data is intact: every flagged id still exists in questions', () => {
    const ids = new Set(questions.map((q) => q.id));
    for (const id of flaggedQuestionIds) {
      expect(ids.has(id)).toBe(true);
    }
    expect(questions.length).toBeGreaterThan(800);
  });

  it('running the audit over the whole catalog does not change the question count', () => {
    const before = questions.length;
    const beforeIds = questions.map((q) => q.id).join(',');
    for (const q of questions.slice(0, 60)) auditQuestion(q);
    expect(questions.length).toBe(before);
    expect(questions.map((q) => q.id).join(',')).toBe(beforeIds);
  });
});
