import { describe, expect, it } from 'vitest';
import { passages, questionById, questions, quizzes } from '../src/data/content';
import { domainOfTopic } from '../src/lib/domains';
import { containsDisallowedLatin } from '../src/lib/latinText';
import { auditQuestion } from '../src/lib/audit';

const passageByIdLocal = new Map(passages.map((p) => [p.id, p]));
import {
  generateAnalogy,
  generateArithmetic,
  generateFigureQuestion,
  generateLogic,
  generateSeries,
  generateVerbal,
  generateWordProblem,
} from '../src/lib/generators';
import { makeRng } from '../src/lib/rng';
import { generateReadingPassage, generateSentence } from '../src/lib/textGenerators';
import type { Difficulty } from '../src/types';

const latin = /[A-Za-z]/;

describe('content bundle', () => {
  it('has at least 18 combined sheets, 6 per difficulty tier, all domains mixed', () => {
    const sheets = quizzes.filter((q) => q.kind === 'review');
    expect(sheets.length).toBeGreaterThanOrEqual(18);
    // §36: displayed levels are computed from measured scores; tiers
    // here are the authored targets (sheets 1–6 → 1, 7–12 → 2, 13–18 → 3).
    for (const level of [1, 2, 3]) {
      const inTier = sheets.filter((q) => {
        const match = q.id.match(/^sheet-combined-(\d+)$/);
        if (!match) return false;
        const num = Number(match[1]);
        return (num <= 6 ? 1 : num <= 12 ? 2 : 3) === level;
      });
      expect(inTier.length).toBeGreaterThanOrEqual(6);
    }
    for (const sheet of sheets) {
      // §54: the תעודות guide sheet is a short single-passage practice
      // sheet, exempt from the 12–15 / three-domain bands.
      if (sheet.track === 'reports') {
        expect(sheet.questionIds.length).toBeGreaterThanOrEqual(1);
        continue;
      }
      // §62: Gifted sheets are single-chapter (15 questions each).
      if (sheet.contentTrack === 'gifted') {
        expect(sheet.questionIds.length).toBeGreaterThanOrEqual(15);
        expect(sheet.questionIds.length).toBeLessThanOrEqual(20);
        continue;
      }
      expect(sheet.questionIds.length).toBeGreaterThanOrEqual(12);
      expect(sheet.questionIds.length).toBeLessThanOrEqual(15);
      const domains = new Set(sheet.topicIds.map((t) => domainOfTopic(t)));
      expect(domains.has('quantitative')).toBe(true);
      expect(domains.has('verbal')).toBe(true);
      expect(domains.has('figural')).toBe(true);
      // §31: tight domain bands apply to the original combined sheets.
      if (!sheet.id.startsWith('sheet-combined-')) continue;
      expect(sheet.title).toContain('דף חזרה');
      const counts = { quantitative: 0, verbal: 0, figural: 0 };
      for (const topicId of sheet.topicIds) {
        const count = sheet.questionIds.filter(
          (qid) => questionById.get(qid)?.topicId === topicId,
        ).length;
        counts[domainOfTopic(topicId)] += count;
      }
      expect(counts.quantitative).toBeGreaterThanOrEqual(5);
      expect(counts.quantitative).toBeLessThanOrEqual(6);
      expect(counts.verbal).toBeGreaterThanOrEqual(5);
      expect(counts.verbal).toBeLessThanOrEqual(6);
      expect(counts.figural).toBeGreaterThanOrEqual(2);
      expect(counts.figural).toBeLessThanOrEqual(3);
    }
  });

  it('every exam has exactly 100 questions', () => {
    const exams = quizzes.filter((q) => q.kind === 'exam');
    expect(exams.length).toBeGreaterThanOrEqual(6);
    for (const exam of exams) expect(exam.questionIds.length).toBe(100);
  });

  it('every question has 4 options and no disallowed Latin letters (§31.4)', () => {
    for (const q of questions) {
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.stem.trim().length).toBeGreaterThan(0);
      // §34: MALFORMED/UNDERSPECIFIED questions carry no explanation
      // until the author repairs them; all others must have one.
      const verdict = auditQuestion(
        q,
        q.passageId ? passageByIdLocal.get(q.passageId) : undefined,
      ).verdict;
      if (verdict === 'MALFORMED' || verdict === 'UNDERSPECIFIED') {
        expect(q.explanation.trim()).toBe('');
      } else {
        expect(q.explanation.trim().length).toBeGreaterThan(0);
      }
      // §31.4: English-chapter items exempt; single-letter math
      // variables allowed; any other Latin fails.
      if (q.topicId !== 'english') {
        expect(containsDisallowedLatin(q.stem)).toBe(false);
        expect(containsDisallowedLatin(q.explanation)).toBe(false);
      }
      for (const option of q.options) {
        if (option.text && q.topicId !== 'english') {
          expect(containsDisallowedLatin(option.text)).toBe(false);
        }
      }
    }
    for (const p of passages) {
      expect(latin.test(p.title)).toBe(false);
      expect(latin.test(p.text)).toBe(false);
    }
  });

  it('correctIndex distribution is balanced within 15%..40% per bucket', () => {
    const balance = [0, 0, 0, 0];
    for (const q of questions) balance[q.correctIndex] += 1;
    for (const n of balance) {
      const pct = (n / questions.length) * 100;
      expect(pct).toBeGreaterThanOrEqual(15);
      expect(pct).toBeLessThanOrEqual(40);
    }
  });
});

describe('generators', () => {
  const makers = [
    generateArithmetic,
    generateWordProblem,
    generateSeries,
    generateFigureQuestion,
    generateAnalogy,
    generateVerbal,
    generateLogic,
    generateSentence,
  ] as const;

  it('each generator produces 4 distinct options with a valid correct index', () => {
    const rng = makeRng('test-generators');
    for (const make of makers) {
      for (const difficulty of [1, 2, 3] as Difficulty[]) {
        for (let i = 0; i < 8; i += 1) {
          const q = make(rng, difficulty);
          expect(q.options.length).toBe(4);
          expect(q.correctIndex).toBeGreaterThanOrEqual(0);
          expect(q.correctIndex).toBeLessThanOrEqual(3);
          const sigs = q.options.map((o) =>
            o.text !== undefined ? `t:${o.text}` : `f:${JSON.stringify(o.figure)}`,
          );
          const hasFigures = q.options.some((o) => o.figure !== undefined);
          // Odd-one-out questions legitimately repeat the common shape three times.
          if (hasFigures) expect(new Set(sigs).size).toBeGreaterThanOrEqual(2);
          else expect(new Set(sigs).size).toBe(4);
          expect(latin.test(q.stem)).toBe(false);
          expect(latin.test(q.explanation)).toBe(false);
        }
      }
    }
  });

  it('generated reading passages have 5 four-option questions without Latin', () => {
    const rng = makeRng('test-reading');
    for (let i = 0; i < 12; i += 1) {
      const passage = generateReadingPassage(rng, 2);
      expect(passage.questions.length).toBe(5);
      expect(latin.test(passage.text)).toBe(false);
      for (const q of passage.questions) expect(q.options.length).toBe(4);
    }
  });
});
