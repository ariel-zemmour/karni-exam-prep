// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  GIFTED_CHAPTERS,
  GIFTED_CHAPTER_IDS,
  giftedChapterById,
} from '../src/config/gifted';
import { questions, quizzes } from '../src/data/content';
import { videos } from '../src/data/videos';
import { auditQuestion } from '../src/lib/audit';
import { makeRng } from '../src/lib/rng';
import { generateVerbalGifted, generateSentenceExtra } from '../src/lib/textGenerators';
import { generateAnalogy } from '../src/lib/generators';
import { generateFigureQuestion } from '../src/lib/generators';
import type { Question } from '../src/types';

type RawLike = {
  stem: string;
  options: { text?: string; figure?: Question['figure'] }[];
  correctIndex: number;
  explanation: string;
  topicId: Question['topicId'];
};

function toQuestion(raw: RawLike): Question {
  return {
    id: 'test-57',
    topicId: raw.topicId,
    track: 'gifted',
    contentTrack: 'gifted',
    difficulty: 2,
    stem: raw.stem,
    options: raw.options,
    correctIndex: raw.correctIndex,
    explanation: raw.explanation,
    relationLabel: (raw as { relationLabel?: string }).relationLabel,
  };
}

describe('§57.2 provisional chapter map (structure only)', () => {
  it('contains all three domains with the §57.2 chapters', () => {
    const domains = new Set(GIFTED_CHAPTERS.map((c) => c.domain));
    expect(domains).toEqual(new Set(['verbal', 'quantitative', 'figural']));
    expect(GIFTED_CHAPTER_IDS).toContain('analogy-relation');
    expect(GIFTED_CHAPTER_IDS).toContain('sentence-connectors');
    expect(GIFTED_CHAPTER_IDS).toContain('matrix-3x3');
    expect(giftedChapterById('number-series')?.domain).toBe('quantitative');
    expect(giftedChapterById('belt-speed')?.referenceAges).toBe('12–14');
    expect(GIFTED_CHAPTERS.length).toBe(21);
  });

  it('reports/content-review.md records both samples as reference only and the map as pending approval', () => {
    const review = readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8');
    expect(review).toContain('reference only');
    expect(review).toContain('גאונצ׳יק');
    expect(review).toContain('נועם');
    expect(review).toContain('אינו מכון לב');
    expect(review).toContain('נדרש אישור מהמכון');
    expect(review).not.toContain('אושר על ידי הבעלים');
  });
});

// §59.2: these four tests are labeled "checks provisional map" — they
// exercise shared generators on synthetic items and never read any
// item from the Gifted set (which is empty, §56.5). They are not
// counted in any Gifted-set total.
describe('§57.5 item-type probes — checks provisional map (capability only, nothing enters the set)', () => {
  it('checks provisional map: analogy items produce a valid single-answer MC item', () => {
    const rng = makeRng('test-57-analogy');
    for (let i = 0; i < 10; i += 1) {
      const raw = generateAnalogy(rng, 2);
      expect(raw.options.length).toBe(4);
      const q = toQuestion(raw);
      const outcome = auditQuestion(q);
      expect(outcome.validIndices).toEqual([raw.correctIndex]);
    }
  });

  it('checks provisional map: sentence-completion items produce a valid single-answer MC item', () => {
    const rng = makeRng('test-57-sentence');
    let found = 0;
    for (let i = 0; i < 200 && found < 3; i += 1) {
      const raw = generateSentenceExtra(rng, 2);
      expect(raw.options.length).toBe(4);
      const outcome = auditQuestion(toQuestion(raw));
      if (outcome.verdict === 'VALID') {
        expect(outcome.validIndices).toEqual([raw.correctIndex]);
        found += 1;
      }
    }
    expect(found).toBe(3);
  });

  it('checks provisional map: figural items produce a valid single-answer MC item', () => {
    const rng = makeRng('test-57-figural');
    let found = 0;
    for (let i = 0; i < 200 && found < 3; i += 1) {
      const raw = generateFigureQuestion(rng, 2);
      expect(raw.options.length).toBe(4);
      const outcome = auditQuestion(toQuestion(raw));
      if (outcome.verdict === 'VALID') {
        expect(outcome.validIndices).toEqual([raw.correctIndex]);
        found += 1;
      }
    }
    expect(found).toBe(3);
  });

  it('checks provisional map: gifted verbal generator produces valid MC items (future pool, not in the set)', () => {
    const rng = makeRng('test-57-verbal-gifted');
    for (let i = 0; i < 10; i += 1) {
      const raw = generateVerbalGifted(rng, 2);
      expect(raw.options.length).toBe(4);
      const q = toQuestion(raw);
      const outcome = auditQuestion(q);
      expect(outcome.validIndices).toEqual([raw.correctIndex]);
    }
  });
});

// §62 supersedes §57.4's pre-confirmation ban: the set is built now,
// every item solver-valid and labeled provisional (see section62.test.ts).
describe('§57.4/§57.5 (superseded by §62: set built, labeled provisional)', () => {
  it('gifted items exist and are all solver-valid 4-option items', () => {
    const giftedQs = questions.filter((q) => q.contentTrack === 'gifted');
    expect(giftedQs.length).toBeGreaterThan(0);
    expect(quizzes.filter((q) => q.contentTrack === 'gifted').length).toBeGreaterThan(0);
    expect(videos.filter((v) => v.contentTrack === 'gifted').length).toBeGreaterThanOrEqual(6);
    for (const q of giftedQs) {
      expect(q.options.length).toBe(4);
      expect(auditQuestion(q).verdict).toBe('VALID');
    }
  });
});
