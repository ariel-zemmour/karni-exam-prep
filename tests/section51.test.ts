// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  getQuizQuestions,
  passageById,
  questionById,
  quizById,
  section51HiddenItems,
} from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';
import { evalExpression } from '../src/lib/solvers';
import type { Question } from '../src/types';

function countOps(stem: string): number {
  const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
  if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
  return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
}

function cloneExamA1Item(): Question {
  const quiz = quizById.get('exam-a-1');
  return getQuizQuestions(quiz!)[40] as Question;
}

describe('§51.3 recomputed marked items', () => {
  it('"3 − 3 × 3" is −6 and CONTRADICTORY when the options are 9, 6, 12, 7', () => {
    expect(evalExpression('3 - 3 * 3')?.toString()).toBe('-6');
    const q: Question = {
      ...cloneExamA1Item(),
      id: 'test-51-q61',
      stem: 'כמה זה 3 − 3 × 3?',
      options: ['9', '6', '12', '7'].map((text) => ({ text })),
      correctIndex: 1,
      explanation: 'התשובה הנכונה היא ב: 3 − 3 × 3 = -6.',
    };
    const outcome = auditQuestion(q);
    expect(outcome.validIndices).toEqual([]);
    expect(outcome.verdict).toBe('CONTRADICTORY');
  });

  it('"1000 + 884" has the correct key 1884 but is a single operation', () => {
    const q: Question = {
      ...cloneExamA1Item(),
      id: 'test-51-q62',
      stem: 'כמה זה 1000 + 884?',
      options: ['1894', '1885', '1884', '1883'].map((text) => ({ text })),
      correctIndex: 2,
      explanation: 'התשובה הנכונה היא ג: 1000 + 884 = 1884.',
    };
    const outcome = auditQuestion(q);
    expect(outcome.validIndices).toEqual([2]);
    expect(outcome.verdict).toBe('VALID');
    expect(countOps(q.stem)).toBe(1);
  });

  it('"20 + 11" has the correct key 31 but is a single operation', () => {
    const q: Question = {
      ...cloneExamA1Item(),
      id: 'test-51-q63',
      stem: 'מהי התוצאה של 20 + 11?',
      options: ['32', '30', '41', '31'].map((text) => ({ text })),
      correctIndex: 3,
      explanation: 'התשובה הנכונה היא ד: 20 + 11 = 31.',
    };
    const outcome = auditQuestion(q);
    expect(outcome.validIndices).toEqual([3]);
    expect(outcome.verdict).toBe('VALID');
    expect(countOps('כמה זה 20 + 11?')).toBe(1);
  });
});

describe('§51.2 exam-a-1 level repair', () => {
  it('exam-a-1 has exactly 100 items, none below level 2, no single-operation arithmetic', () => {
    const quiz = quizById.get('exam-a-1');
    const shown = getQuizQuestions(quiz!);
    expect(shown.length).toBe(100);
    expect(shown.every((q) => q.difficulty >= 2)).toBe(true);
    expect(
      shown.filter((q) => q.topicId === 'arithmetic' && countOps(q.stem) < 2),
    ).toEqual([]);
    for (const q of shown) {
      const outcome = auditQuestion(
        q,
        q.passageId ? passageById.get(q.passageId) : undefined,
      );
      expect(outcome.validIndices).toEqual([q.correctIndex]);
    }
  });

  it('q-61 is hidden from exam-a-1 but stays in the bank, listed with its reason', () => {
    const quiz = quizById.get('exam-a-1');
    expect(quiz!.questionIds).not.toContain('q-61');
    expect(questionById.get('q-61')?.stem).toBe('כמה זה 3 × 3 − 3?');
    const entry = section51HiddenItems.find((h) => h.oldQuestionId === 'q-61');
    expect(entry?.reason).toContain('level too low for ages 12-14');
  });

  it('every §51-hidden item is absent from its ages 12–14 exam and kept in the bank', () => {
    const inScopeIds = ['exam-a-1', 'exam-a-2', 'exam-a-3'];
    const shownIds = new Set(
      inScopeIds.flatMap((id) => quizById.get(id)!.questionIds),
    );
    for (const hidden of section51HiddenItems) {
      expect(questionById.has(hidden.oldQuestionId)).toBe(true);
      expect(shownIds.has(hidden.oldQuestionId)).toBe(false);
    }
  });
});
