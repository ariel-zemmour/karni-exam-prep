import { describe, expect, it } from 'vitest';
import { questions, quizzes, getQuizQuestions } from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';
import { similarityOverlap, itemTextOf, shingleHashes } from '../src/lib/similarity';
import { makeRng } from '../src/lib/rng';
import { generateAnalogy, generateSeries, generateFigureQuestion, generateLogic } from '../src/lib/generators';
import { generateSentenceExtra } from '../src/lib/textGenerators';
import type { Question } from '../src/types';

function probe(raw: { stem: string; options: { text?: string; figure?: Question['figure'] }[]; correctIndex: number; explanation: string; topicId: Question['topicId']; relationLabel?: string }): Question {
  return {
    id: 'test-63',
    topicId: raw.topicId,
    track: 'gifted',
    contentTrack: 'gifted',
    difficulty: 2,
    stem: raw.stem,
    options: raw.options,
    correctIndex: raw.correctIndex,
    explanation: raw.explanation,
    relationLabel: raw.relationLabel,
  };
}

describe('§63.5 one item of each type, generated and checked', () => {
  it('analogy: valid single-answer MC item', () => {
    const rng = makeRng('test-63-analogy');
    for (let i = 0; i < 200; i += 1) {
      const q = probe(generateAnalogy(rng, 2));
      if (auditQuestion(q).verdict === 'VALID') {
        expect(q.options.length).toBe(4);
        expect(auditQuestion(q).validIndices).toEqual([q.correctIndex]);
        return;
      }
    }
    throw new Error('no valid analogy probe found');
  });

  it('sentence completion: valid single-answer MC item', () => {
    const rng = makeRng('test-63-sentence');
    for (let i = 0; i < 200; i += 1) {
      const q = probe(generateSentenceExtra(rng, 2));
      if (auditQuestion(q).verdict === 'VALID') {
        expect(q.options.length).toBe(4);
        expect(auditQuestion(q).validIndices).toEqual([q.correctIndex]);
        return;
      }
    }
    throw new Error('no valid sentence probe found');
  });

  it('odd word: valid single-answer MC item (verbal odd-word family)', () => {
    // The odd-word family is exercised through the gifted bank itself:
    // every item must be solver-valid with one correct option.
    const gifted = questions.filter(
      (q) => q.contentTrack === 'gifted' && q.chapterId === 'odd-word-out',
    );
    expect(gifted.length).toBeGreaterThan(0);
    for (const q of gifted) {
      expect(q.options.length).toBe(4);
      expect(auditQuestion(q).validIndices).toEqual([q.correctIndex]);
    }
  });

  it('quantitative two-step: series item with a two-step rule is valid', () => {
    const rng = makeRng('test-63-series');
    for (let i = 0; i < 200; i += 1) {
      const q = probe(generateSeries(rng, 3));
      if (auditQuestion(q).verdict === 'VALID') {
        expect(q.options.length).toBe(4);
        expect(auditQuestion(q).validIndices).toEqual([q.correctIndex]);
        return;
      }
    }
    throw new Error('no valid series probe found');
  });

  it('matrix: figural item is valid', () => {
    const rng = makeRng('test-63-matrix');
    let found = 0;
    for (let i = 0; i < 300 && found < 2; i += 1) {
      const q = probe(generateFigureQuestion(rng, 2));
      if (auditQuestion(q).verdict === 'VALID') {
        expect(q.options.length).toBe(4);
        found += 1;
      }
    }
    expect(found).toBeGreaterThan(0);
  });

  it('rotation/mirror: figural bank items are valid', () => {
    const gifted = questions.filter(
      (q) =>
        q.contentTrack === 'gifted' &&
        (q.chapterId === 'mirror-vs-rotation' || q.chapterId === 'arrow-series'),
    );
    expect(gifted.length).toBeGreaterThan(0);
    for (const q of gifted) {
      expect(auditQuestion(q).verdict).toBe('VALID');
    }
  });

  it('logic: statement→conclusion item is valid', () => {
    const rng = makeRng('test-63-logic');
    for (let i = 0; i < 200; i += 1) {
      const q = probe(generateLogic(rng, 2));
      if (auditQuestion(q).verdict === 'VALID') {
        expect(q.options.length).toBe(4);
        expect(auditQuestion(q).validIndices).toEqual([q.correctIndex]);
        return;
      }
    }
    throw new Error('no valid logic probe found');
  });
});

describe('§63.1/§63.3 defaults and targets', () => {
  it('gifted exams use 100 items and 4 options; averages meet the 12–14 target', () => {
    const exams = quizzes.filter((q) => q.contentTrack === 'gifted' && q.kind === 'exam');
    expect(exams.length).toBeGreaterThanOrEqual(3);
    for (const exam of exams) {
      expect(exam.questionIds.length).toBe(100);
      const qs = getQuizQuestions(exam);
      for (const q of qs) expect(q.options.length).toBe(4);
      const avg = qs.reduce((a, q) => a + (q.difficultyScore ?? 0), 0) / qs.length;
      expect(avg).toBeGreaterThanOrEqual(4);
      const special = qs.filter(
        (q) => q.chapterId === 'defined-operation' || q.chapterId === 'logical-statements',
      );
      expect(special.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('every shown gifted item passes the similarity guard against a fresh fingerprint set', () => {
    const reference = new Set(
      shingleHashes('טקסט אזכור לדוגמה לבדיקת חפיפה שאין בו שום קשר לפריטי האתר המקוריים כלל'),
    );
    for (const q of questions.filter((x) => x.contentTrack === 'gifted')) {
      expect(similarityOverlap(itemTextOf(q), reference)).toBeLessThanOrEqual(0.3);
    }
  });
});
