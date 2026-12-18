import { describe, expect, it } from 'vitest';
import { getQuizQuestions, passageById, quizById } from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';
import { buildStructuredExplanation } from '../src/lib/explanation';
import { cell, matrixFigure, qCell, shape, shapeFigure } from '../src/lib/figures';
import { solveFigural, solveLogic, solveSeries } from '../src/lib/solvers';
import type { Question, ShapeKind } from '../src/types';

function latinQuestion(
  options: ShapeKind[],
  correctIndex: number,
): Question {
  const kinds: ShapeKind[] = ['circle', 'diamond', 'pentagon'];
  const cells = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      cells.push(
        r === 2 && c === 2
          ? qCell()
          : cell([shape(kinds[(r + c) % 3], { fill: 'solid', scale: 0.72 })]),
      );
    }
  }
  return {
    id: 'test-latin',
    topicId: 'figures',
    track: 'stage-b',
    difficulty: 2,
    stem: 'בכל שורה ובכל טור מופיעים שלושה צורות שונות. איזו צורה חסרה במשבצת המסומנת?',
    figure: matrixFigure(cells),
    options: options.map((kind) => ({
      figure: shapeFigure(shape(kind, { fill: 'solid', scale: 0.72 })),
    })),
    correctIndex,
    explanation:
      'בכל שורה ובכל טור כל צורה מופיעה פעם אחת בדיוק. בשורה השלישית כבר מופיעים מחומש ועיגול, ולכן במשבצת החסרה מופיע מעוין.',
  };
}

describe('§18 regression: sheet-combined-2 question 15', () => {
  it('grades the filled diamond (ג) as the only valid option', () => {
    const quiz = quizById.get('sheet-combined-2');
    expect(quiz).toBeTruthy();
    const questions = getQuizQuestions(quiz as NonNullable<typeof quiz>);
    const q15 = questions[14];
    expect(q15.topicId).toBe('figures');
    // Options: א circle, ב pentagon, ג diamond, ד heart.
    expect(q15.correctIndex).toBe(2);
    const result = solveFigural(q15);
    expect(result?.solver).toBe('figural-latin-matrix');
    expect(result?.validIndices).toEqual([2]);
    const outcome = auditQuestion(q15);
    expect(outcome.status).toBe('pass');
    expect(q15.explanation).toContain('מעוין');
    expect(q15.explanation).toContain('פעם אחת בדיוק');
    expect(q15.explanation).toContain('מחומש');
    expect(q15.explanation).toContain('עיגול');
    // §38: the stem must not state the rule (discovery stays with the child).
    expect(q15.stem).not.toContain('בכל שורה ובכל טור');
  });

  it('structured explanation names ג and the diamond, never ב as the answer', () => {
    const quiz = quizById.get('sheet-combined-2') as NonNullable<
      ReturnType<typeof quizById.get>
    >;
    const q15 = getQuizQuestions(quiz)[14];
    const structured = buildStructuredExplanation(q15);
    expect(structured.conclusion).toContain('ג');
    expect(structured.conclusion).toContain('מעוין');
    expect(structured.conclusion).not.toContain('התשובה הנכונה היא ב');
    expect(structured.steps.join(' ')).toContain('מעוין');
  });
});

describe('figural matrix solver', () => {
  it('returns the diamond for the reported layout', () => {
    const question = latinQuestion(['circle', 'pentagon', 'diamond', 'heart'], 2);
    const result = solveFigural(question);
    expect(result?.validIndices).toEqual([2]);
    expect(auditQuestion(question).status).toBe('pass');
  });

  it('flags a matrix with two valid options as ambiguous', () => {
    // Two identical diamond options both satisfy the rule.
    const question = latinQuestion(['diamond', 'pentagon', 'diamond', 'circle'], 0);
    const result = solveFigural(question);
    expect(result?.validIndices).toEqual([0, 2]);
    const outcome = auditQuestion(question);
    expect(outcome.status).toBe('fail');
    expect(outcome.problems.join(' ')).toContain('ambiguous');
  });

  it('flags a wrong key', () => {
    const question = latinQuestion(['circle', 'pentagon', 'diamond', 'heart'], 1);
    const outcome = auditQuestion(question);
    expect(outcome.status).toBe('fail');
    expect(outcome.problems.join(' ')).toContain('key mismatch');
  });
});

describe('series solver', () => {
  function seriesQuestion(display: string, options: string[], correctIndex: number): Question {
    return {
      id: 'test-series',
      topicId: 'series',
      track: 'stage-b',
      difficulty: 2,
      stem: `מהו המספר החסר בסדרה? ${display}`,
      options: options.map((text) => ({ text })),
      correctIndex,
      explanation: 'חוק הסדרה.',
    };
  }

  it('solves a ×2+3 sequence', () => {
    const result = solveSeries(seriesQuestion('4, 11, 25, 53, □', ['110', '106', '119', '109'], 3));
    expect(result?.validIndices).toEqual([3]);
  });

  it('solves consecutive primes', () => {
    const result = solveSeries(seriesQuestion('17, 19, 23, 29, □', ['31', '71', '29', '34'], 0));
    expect(result?.validIndices).toEqual([0]);
  });

  it('solves an interleaved sequence', () => {
    const result = solveSeries(seriesQuestion('16, 71, 24, 83, 32, □', ['90', '94', '95', '98'], 2));
    expect(result?.validIndices).toEqual([2]);
  });
});

describe('logic solver', () => {
  it('brute-forces the height ordering', () => {
    const question: Question = {
      id: 'test-logic',
      topicId: 'logic',
      track: 'stage-b',
      difficulty: 2,
      stem: 'דני נמוך מ־אורי, נועם גבוה מ־רון, נועם נמוך מ־דני. מי הנמוך מכולם?',
      options: [{ text: 'נועם' }, { text: 'רון' }, { text: 'אורי' }, { text: 'דני' }],
      correctIndex: 1,
      explanation: 'לפי הסדר ניתן להסיק שרון הנמוך מכולם.',
    };
    expect(solveLogic(question)?.validIndices).toEqual([1]);
  });
});

describe('relation-label families', () => {
  it('sentence questions carry a stored label and pass the label audit', async () => {
    const { questions } = await import('../src/data/content');
    // §34: well-formed items (with a visible blank) pass the label
    // audit; blank-less items are MALFORMED and queued for repair.
    const sentence = questions.find(
      (q) => q.topicId === 'sentences' && /□|____/.test(q.stem),
    );
    expect(sentence).toBeTruthy();
    expect(sentence?.relationLabel).toBeTruthy();
    expect(auditQuestion(sentence as Question).status).toBe('label-pass');
  });

  it('reading questions carry the reading label and reference their passage', async () => {
    const { questions } = await import('../src/data/content');
    const reading = questions.find((q) => q.topicId === 'reading' && q.passageId);
    expect(reading).toBeTruthy();
    expect(reading?.relationLabel).toBe('הבנת הנקרא');
    const passage = reading?.passageId ? passageById.get(reading.passageId) : undefined;
    expect(auditQuestion(reading as Question, passage).status).not.toBe('fail');
  });
});
