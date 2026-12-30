// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { getQuizQuestions, questionById, questions, quizById } from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';

const LEAKS = [
  'כל צורה',
  'כל מילוי',
  'פעם אחת בכל שורה',
  'בכל שורה ובכל עמודה',
  'במטריצה של שלוש על שלוש',
];

function hasDots(q: (typeof questions)[number]): boolean {
  return (q.figure?.cells ?? []).some((c) =>
    c.shapes.some((s) => s.fill === 'dots'),
  );
}

describe('§68 stem cleanliness', () => {
  it('no stem in either set leaks the rule', () => {
    for (const q of questions) {
      for (const phrase of LEAKS) {
        expect(q.stem).not.toContain(phrase);
      }
    }
  });

  it('no stem contains an internal "שאלה N" label', () => {
    for (const q of questions) {
      expect(/שאלה\s*\d+/.test(q.stem)).toBe(false);
    }
  });

  it('gifted matrix items use the neutral stem exactly', () => {
    const giftedFigural = questions.filter(
      (q) => q.contentTrack === 'gifted' && q.topicId === 'figures',
    );
    expect(giftedFigural.length).toBeGreaterThan(0);
    for (const q of giftedFigural) {
      expect(q.stem).toBe('איזו צורה חסרה במשבצת השאלה?');
      const outcome = auditQuestion(q);
      expect(outcome.verdict).toBe('VALID');
      expect(outcome.validIndices).toEqual([q.correctIndex]);
    }
  });

  it('"נקודות" appears only when the figure actually has dots', () => {
    for (const q of questions) {
      if (q.stem.includes('נקודות')) {
        expect(hasDots(q)).toBe(true);
      }
    }
  });

  it('sheet-gifted-1 questions 19 and 20 are clean', () => {
    const sheet = quizById.get('sheet-gifted-1')!;
    const qs = getQuizQuestions(sheet);
    expect(qs.length).toBe(20);
    for (const pos of [18, 19]) {
      const q = qs[pos]!;
      expect(/שאלה\s*\d+/.test(q.stem)).toBe(false);
      for (const phrase of LEAKS) {
        expect(q.stem).not.toContain(phrase);
      }
      if (q.stem.includes('נקודות')) {
        expect(hasDots(q)).toBe(true);
      }
      const real = questionById.get(q.id);
      expect(real?.stem).toBe(q.stem);
    }
  });
});
