import { describe, expect, it } from 'vitest';
import {
  applyFinalForms,
  finalizeFromTiles,
  hasFinalForm,
  normalizeWord,
  wordsEqual,
} from '../src/lib/finalLetters';

describe('finalLetters', () => {
  it('applies final form to the last letter only', () => {
    expect(applyFinalForms('מלכ')).toBe('מלך');
    expect(applyFinalForms('שמש')).toBe('שמש');
    expect(applyFinalForms('ארצ')).toBe('ארץ');
    expect(applyFinalForms('')).toBe('');
  });

  it('finalizeFromTiles and wordsEqual ignore form differences', () => {
    expect(finalizeFromTiles(['מ', 'ל', 'כ'])).toBe('מלך');
    expect(wordsEqual('מלך', 'מלכ')).toBe(true);
    expect(wordsEqual('שמש', 'שםש')).toBe(true);
    expect(wordsEqual('שמש', 'שמר')).toBe(false);
  });

  it('normalizeWord regularizes final forms', () => {
    expect(normalizeWord('מלך')).toBe('מלכ');
  });

  it('hasFinalForm', () => {
    expect(hasFinalForm('כ')).toBe(true);
    expect(hasFinalForm('ך')).toBe(true);
    expect(hasFinalForm('א')).toBe(false);
  });
});
