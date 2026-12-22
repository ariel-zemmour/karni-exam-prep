import { describe, expect, it } from 'vitest';
import { getQuizQuestions, questionById, questions, quizzes } from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';
import { evalExpression, solveArithmetic } from '../src/lib/solvers';
import type { Question } from '../src/types';

function arithWith(stem: string, options: string[], correctIndex: number): Question {
  return {
    id: 'test-arith',
    topicId: 'arithmetic',
    track: 'grades-7-9',
    difficulty: 3,
    stem,
    options: options.map((text) => ({ text })),
    correctIndex,
    explanation: '',
  };
}

const countOps = (stem: string): number => {
  const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
  if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
  return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
};

describe('§48 exact arithmetic and two-operation rule', () => {
  it('"3 − 8 × 3" evaluates to −21 and is CONTRADICTORY with options 21, 27, 22, 24', () => {
    expect(evalExpression('3 - 8 × 3')?.toString()).toBe('-21');
    const q = arithWith('כמה זה 3 − 8 × 3?', ['21', '27', '22', '24'], 0);
    const solved = solveArithmetic(q);
    expect(solved?.validIndices).toEqual([]);
    expect(auditQuestion(q).verdict).not.toBe('VALID');
  });

  it('"7 − 7 × 7" evaluates to −42 and is CONTRADICTORY with options 56, 42, 49, 43', () => {
    expect(evalExpression('7 - 7 × 7')?.toString()).toBe('-42');
    const q = arithWith('כמה זה 7 − 7 × 7?', ['56', '42', '49', '43'], 1);
    const solved = solveArithmetic(q);
    expect(solved?.validIndices).toEqual([]);
    expect(auditQuestion(q).verdict).not.toBe('VALID');
  });

  it('a sign-error distractor is labeled and named in the explanation', () => {
    const withMistake = quizzes
      .flatMap((quiz) => getQuizQuestions(quiz))
      .find((q) => q.mistakeLabel && q.mistakeDistractorIndex !== undefined);
    expect(withMistake).toBeTruthy();
    expect(withMistake!.options[withMistake!.mistakeDistractorIndex!]?.text).toBeTruthy();
    expect(withMistake!.explanation).toContain(withMistake!.mistakeLabel!);
    const outcome = auditQuestion(withMistake!);
    expect(outcome.verdict).toBe('VALID');
  });

  it('every arithmetic item in grades-7-9 and exam-a-* exams has at least two operations and an exact key', () => {
    for (const quiz of quizzes) {
      const inScope =
        quiz.kind === 'exam' &&
        (quiz.track === 'grades-7-9' || quiz.id.startsWith('exam-a-'));
      if (!inScope) continue;
      for (const q of getQuizQuestions(quiz)) {
        if (q.topicId !== 'arithmetic') continue;
        expect(countOps(q.stem), `${quiz.id}/${q.id}: ${q.stem}`).toBeGreaterThanOrEqual(2);
        const outcome = auditQuestion(q);
        expect(outcome.validIndices, `${quiz.id}/${q.id}`).toEqual([q.correctIndex]);
      }
    }
  });

  it('exam-a-1 hides the original questions 44 and 45', () => {
    const exam = quizzes.find((q) => q.id === 'exam-a-1');
    expect(exam).toBeTruthy();
    expect(exam!.questionIds).not.toContain('q-44');
    expect(exam!.questionIds).not.toContain('q-45');
    expect(questions.some((q) => q.id === 'q-44')).toBe(true);
    expect(questions.some((q) => q.id === 'q-45')).toBe(true);
    expect(questionById.get('q-44')).toBeTruthy();
  });
});
