import { describe, expect, it } from 'vitest';
import { countCorrect, formatClock, percent, scoreBand, starsForRatio } from '../src/lib/scoring';

describe('scoring', () => {
  it('percent rounds and handles empty quizzes', () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(2, 3)).toBe(67);
    expect(percent(0, 0)).toBe(0);
    expect(percent(5, 5)).toBe(100);
  });

  it('score bands', () => {
    expect(scoreBand(95)).toBe('high');
    expect(scoreBand(75)).toBe('good');
    expect(scoreBand(55)).toBe('ok');
    expect(scoreBand(10)).toBe('low');
  });

  it('countCorrect only counts exact matches', () => {
    const questions = [
      { id: 'a', correctIndex: 1 },
      { id: 'b', correctIndex: 0 },
    ];
    expect(countCorrect({ a: 1, b: 2 }, questions)).toBe(1);
    expect(countCorrect({}, questions)).toBe(0);
  });

  it('stars and clock', () => {
    expect(starsForRatio(0.95)).toBe(3);
    expect(starsForRatio(0.7)).toBe(2);
    expect(starsForRatio(0.2)).toBe(1);
    expect(starsForRatio(0)).toBe(0);
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(0)).toBe('0:00');
  });
});
