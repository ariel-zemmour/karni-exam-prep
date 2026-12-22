// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  getQuizQuestions,
  passageById,
  questionById,
  quizById,
} from '../src/data/content';
import {
  auditQuestion,
  isMalformedPlaceholderEquation,
  placeholderEquationReadings,
} from '../src/lib/audit';
import type { Question } from '../src/types';

function baseArithmetic(): Question {
  const quiz = quizById.get('exam-a-1');
  const item = getQuizQuestions(quiz!).find((q) => q.topicId === 'arithmetic');
  return item as Question;
}

describe('§52 malformed placeholder equation (exam-a-1 Q73 as worded)', () => {
  it('"× 9 □ + 49 = 13" reads as −4 and 62/9 under the two common readings', () => {
    const readings = placeholderEquationReadings('מהו המספר החסר? × 9 □ + 49 = 13');
    expect(readings.map((r) => r.value?.toString())).toEqual(['-4', '62/9']);
    expect(readings[0]?.label).toContain('□ × 9 + 49 = 13');
    expect(readings[1]?.label).toContain('□ × 9 = 13 + 49');
  });

  it('"× 9 □ + 49 = 13" is MALFORMED and matches no option (8, 4, 14, 5)', () => {
    const q: Question = {
      ...baseArithmetic(),
      id: 'test-52-q73',
      stem: 'מהו המספר החסר? × 9 □ + 49 = 13',
      options: ['8', '4', '14', '5'].map((text) => ({ text })),
      correctIndex: 1,
      explanation: 'התשובה הנכונה היא ב: 9 × 4 + 13 = 49.',
    };
    expect(isMalformedPlaceholderEquation(q.stem)).toBe(true);
    const outcome = auditQuestion(q);
    expect(outcome.verdict).toBe('MALFORMED');
    expect(outcome.validIndices).toEqual([]);
    expect(outcome.problems.join(' ')).toContain('62/9');
    expect(outcome.problems.join(' ')).toContain('-4');
  });

  it('"9 × □ + 13 = 49" (the stored q-73 stem) is parseable with solution 4', () => {
    expect(isMalformedPlaceholderEquation('מהו המספר החסר? 9 × □ + 13 = 49')).toBe(false);
  });
});

describe('§52.4 correctly written placeholder equations still work', () => {
  it('"□ + 127 = 198" parses correctly with the unique solution 71 as the key', () => {
    const q: Question = {
      ...baseArithmetic(),
      id: 'test-52-ok',
      stem: 'מהו המספר החסר? □ + 127 = 198',
      options: ['70', '71', '72', '198'].map((text) => ({ text })),
      correctIndex: 1,
      explanation: 'התשובה הנכונה היא ב: 198 − 127 = 71.',
    };
    expect(isMalformedPlaceholderEquation(q.stem)).toBe(false);
    const outcome = auditQuestion(q);
    expect(outcome.verdict).toBe('VALID');
    expect(outcome.validIndices).toEqual([1]);
  });
});

describe('§52.2 exam-a-1 repair', () => {
  it('question 73 is hidden, replaced, exam still has exactly 100 items, q-73 stays in bank', () => {
    const quiz = quizById.get('exam-a-1');
    const shown = getQuizQuestions(quiz!);
    expect(shown.length).toBe(100);
    expect(quiz!.questionIds).not.toContain('q-73');
    expect(questionById.get('q-73')?.stem).toBe('מהו המספר החסר? 9 × □ + 13 = 49');
    // The replacement at position 73 is a level-2+ solver-checked item.
    const replacement = shown[72] as Question;
    expect(replacement.difficulty).toBeGreaterThanOrEqual(2);
    expect(auditQuestion(replacement).validIndices).toEqual([replacement.correctIndex]);
  });

  it('no shown exam item has a malformed placeholder equation (§52.3 scan)', () => {
    for (const quiz of quizById.values()) {
      if (quiz.kind !== 'exam') continue;
      for (const q of getQuizQuestions(quiz)) {
        expect(isMalformedPlaceholderEquation(q.stem)).toBe(false);
        if (q.stem.includes('□') && q.stem.includes('=')) {
          const outcome = auditQuestion(
            q,
            q.passageId ? passageById.get(q.passageId) : undefined,
          );
          expect(outcome.verdict).toBe('VALID');
          expect(outcome.validIndices).toEqual([q.correctIndex]);
        }
      }
    }
  });
});
