import { describe, expect, it } from 'vitest';
import { passageById, questionById, questions, quizzes } from '../src/data/content';
import {
  DIFFICULTY_WEIGHTS,
  levelForAverage,
  levelForScore,
} from '../src/config/difficulty';
import {
  buildDifficultyReport,
  quizAverageScore,
  quizComputedLevel,
  scoreQuestion,
} from '../src/lib/difficulty';
import type { Question } from '../src/types';

function synthetic(stem: string, options: string[], correctIndex: number): Question {
  return {
    id: 'synthetic',
    topicId: 'arithmetic',
    track: 'stage-a',
    difficulty: 1,
    stem,
    options: options.map((text) => ({ text })),
    correctIndex,
    explanation: '',
  };
}

describe('§36 measured difficulty', () => {
  it('"כמה זה רבע מ־104?" scores in level 1 and is not presented as challenging', () => {
    const quarter = questions.find((q) => q.stem.includes('רבע מ־104'));
    expect(quarter).toBeTruthy();
    expect(levelForScore(quarter?.difficultyScore ?? 99)).toBe(1);
    expect(quarter?.difficultyFeatures).toBeTruthy();

    // The sheet containing it cannot be labeled challenging unless its
    // average reaches level 3.
    for (const quiz of quizzes) {
      if (!quarter || !quiz.questionIds.includes(quarter.id)) continue;
      const average = quizAverageScore(quiz, questionById, passageById);
      expect(quiz.level === 3).toBe(average >= 7);
    }
    // In the current bank it sits in no challenging sheet at all.
    const inChallenging = quizzes.some(
      (z) => z.level === 3 && quarter && z.questionIds.includes(quarter.id),
    );
    expect(inChallenging).toBe(false);
  });

  it('every review sheet label equals the band of its computed average', () => {
    for (const quiz of quizzes.filter((q) => q.kind === 'review')) {
      const average = quizAverageScore(quiz, questionById, passageById);
      expect(quiz.level).toBe(levelForAverage(average));
      if (quiz.level === 3) {
        expect(average).toBeGreaterThanOrEqual(7);
        const high = quiz.questionIds.filter(
          (id) => (questionById.get(id)?.difficultyScore ?? 0) >= 7,
        ).length;
        expect(high / quiz.questionIds.length).toBeGreaterThanOrEqual(0.6);
      }
    }
  });

  it('a two-step problem with close distractors scores higher than a one-step division with distant distractors', () => {
    const twoStep = synthetic('כמה זה 6 × 7 + 5?', ['47', '49', '51', '90'], 0);
    const oneStep = synthetic('כמה זה רבע מ־100?', ['10', '25', '60', '75'], 1);
    const twoStepScore = scoreQuestion(twoStep);
    const oneStepScore = scoreQuestion(oneStep);
    expect(twoStepScore.features.steps).toBe(2);
    expect(oneStepScore.features.steps).toBe(1);
    expect(twoStepScore.features.closeDistractors).toBeGreaterThan(
      oneStepScore.features.closeDistractors,
    );
    expect(twoStepScore.score).toBeGreaterThan(oneStepScore.score);
  });

  it('changing a weight changes scores, labels, and the regenerated audit report', () => {
    const twoStep = synthetic('כמה זה 6 × 7 + 5?', ['47', '49', '51', '90'], 0);
    const base = scoreQuestion(twoStep).score;
    const heavier = scoreQuestion(twoStep, undefined, {
      ...DIFFICULTY_WEIGHTS,
      steps: DIFFICULTY_WEIGHTS.steps * 2,
    }).score;
    expect(heavier).not.toBe(base);

    const lighterWeights = { ...DIFFICULTY_WEIGHTS, steps: 0.1, conditions: 0.1 };
    const labelsDiffer = quizzes
      .filter((q) => q.kind === 'review')
      .some(
        (quiz) =>
          quizComputedLevel(quiz, questionById, passageById, lighterWeights) !== quiz.level,
      );
    expect(labelsDiffer).toBe(true);

    const reportDefault = buildDifficultyReport({
      questions,
      quizzes,
      swaps: [],
      passageById,
    });
    const reportRetuned = buildDifficultyReport({
      questions,
      quizzes,
      swaps: [],
      passageById,
      weights: lighterWeights,
    });
    expect(reportRetuned).not.toBe(reportDefault);
    expect(reportRetuned).toContain('"steps":0.1');
    expect(reportRetuned).toContain('## Questions whose score band does not match');
  });
});
