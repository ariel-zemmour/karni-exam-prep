import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { questions } from '../src/data/content';
import { auditQuestion } from '../src/lib/audit';
import {
  SIMILARITY_LIMIT,
  itemTextOf,
  shingleHashes,
  similarityOverlap,
} from '../src/lib/similarity';
import type { Question } from '../src/types';

describe('§60.5 similarity guard', () => {
  it('an item identical to a reference item fails the guard (100% shingle overlap)', () => {
    const referenceText =
      'מהי התוצאה של התרגיל הבא כאשר מחשבים את המספרים לפי סדר הפעולות המקובל בכיתה';
    const reference = new Set(shingleHashes(referenceText));
    expect(reference.size).toBeGreaterThan(0);
    const identical: Question = {
      id: 'test-60-copy',
      topicId: 'arithmetic',
      track: 'gifted',
      contentTrack: 'gifted',
      difficulty: 2,
      stem: referenceText,
      options: [{ text: 'אחת' }, { text: 'שתיים' }, { text: 'שלוש' }, { text: 'ארבע' }],
      correctIndex: 0,
      explanation: 'אין הסבר.',
    };
    const overlap = similarityOverlap(itemTextOf(identical), reference);
    expect(overlap).toBeGreaterThan(SIMILARITY_LIMIT);
  });

  it('an unrelated original item passes the guard', () => {
    const reference = new Set(
      shingleHashes('טקסט אזכור אחר לגמרי עם מילים שונות לחלוטין שלא קשורות לנושא'),
    );
    const original: Question = {
      id: 'test-60-original',
      topicId: 'arithmetic',
      track: 'gifted',
      contentTrack: 'gifted',
      difficulty: 2,
      stem: 'כמה זה שבע כפול שמונה פחות חמש?',
      options: [{ text: '51' }, { text: '53' }, { text: '56' }, { text: '49' }],
      correctIndex: 0,
      explanation: 'שבע כפול שמונה שווה חמישים ושש, פחות חמש שווה חמישים ואחת.',
    };
    expect(similarityOverlap(itemTextOf(original), reference)).toBeLessThanOrEqual(
      SIMILARITY_LIMIT,
    );
  });
});

describe('§60.4 solver-confirmed keys', () => {
  it('a question whose key the solver cannot confirm is CONTRADICTORY (hidden)', () => {
    const bad: Question = {
      id: 'test-60-bad-key',
      topicId: 'arithmetic',
      track: 'gifted',
      contentTrack: 'gifted',
      difficulty: 2,
      stem: 'כמה זה 12 + 8?',
      options: [{ text: '19' }, { text: '21' }, { text: '22' }, { text: '18' }],
      correctIndex: 0,
      explanation: 'התשובה הנכונה היא א: 19.',
    };
    const outcome = auditQuestion(bad);
    expect(outcome.verdict).toBe('CONTRADICTORY');
    expect(outcome.validIndices).toEqual([]);
  });
});

describe('§60.1/§60.3 records', () => {
  it('permission status and the open length decision are recorded', () => {
    const review = readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8');
    expect(review).toContain('אין הרשאה רשומה');
    expect(review).toContain('נדרש החלטת הבעלים');
    expect(review).toContain('8 מילים');
  });

  // §62 supersedes §60.6's empty-set expectation: original gifted items
  // now exist (structure-modeled, solver-valid, similarity-guarded).
  it('gifted items exist as originals (superseded empty-set rule, §62)', () => {
    const gifted = questions.filter((q) => q.contentTrack === 'gifted');
    expect(gifted.length).toBeGreaterThan(0);
    const review = readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8');
    expect(review).not.toContain('אושר על ידי הבעלים');
    expect(review).toContain('אין הרשאה רשומה');
  });

  it('the fingerprint file is outside the product (never committed)', () => {
    const dir = process.env.KARNI_FINGERPRINT_DIR;
    // In CI/dev the file may not exist; when it does, it must not be
    // under src/ (product) — only the agent workspace.
    if (dir) {
      expect(dir.replace(/\\/g, '/')).not.toContain('/src/');
      expect(existsSync(join(dir, 'reference-shingles.json'))).toBe(true);
    }
  });
});
