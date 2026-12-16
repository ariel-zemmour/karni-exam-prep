import { describe, expect, it } from 'vitest';
import {
  buildQuestionNarrationText,
  buildStructuredExplanation,
  buildWalkthroughSteps,
  readableMathText,
} from '../src/lib/explanation';
import { stepDuration, stepDurationMs } from '../src/lib/walkthrough';
import type { Question } from '../src/types';

const latin = /[A-Za-z]/;

function sampleQuestion(overrides: Partial<Question> = {}): Question {
  return {
    id: 'test-q',
    topicId: 'series',
    track: 'stage-b',
    difficulty: 2,
    stem: 'מהו המספר החסר בסדרה? 4, 7, 10, 13, □',
    options: [{ text: '14' }, { text: '16' }, { text: '15' }, { text: '12' }],
    correctIndex: 1,
    explanation: 'הסדרה עולה ב־3 בכל צעד. לכן אחרי 13 מגיע 16.',
    ...overrides,
  };
}

describe('structured explanations', () => {
  it('builds the 4-part structure with the correct conclusion letter', () => {
    const structured = buildStructuredExplanation(sampleQuestion());
    expect(structured.goal.trim().length).toBeGreaterThan(0);
    expect(structured.steps.length).toBeGreaterThanOrEqual(2);
    expect(structured.eliminate).toContain('אפשר לפסול');
    expect(structured.conclusion).toContain('התשובה הנכונה היא ב');
    expect(structured.conclusion).toContain('16');
  });

  it('series discovery step names the constant difference', () => {
    const structured = buildStructuredExplanation(sampleQuestion());
    expect(structured.steps[0]).toContain('ההפרש');
    expect(structured.steps.join(' ')).toContain('3');
  });

  it('produces no Latin letters in any part', () => {
    const structured = buildStructuredExplanation(sampleQuestion());
    expect(latin.test(structured.goal)).toBe(false);
    expect(latin.test(structured.eliminate)).toBe(false);
    expect(latin.test(structured.conclusion)).toBe(false);
    for (const step of structured.steps) expect(latin.test(step)).toBe(false);
  });

  it('walkthrough steps cover goal, reasoning, elimination and conclusion', () => {
    const steps = buildWalkthroughSteps(sampleQuestion());
    expect(steps.length).toBeGreaterThanOrEqual(4);
    expect(steps[0].stepNumber).toBe(1);
    expect(steps[steps.length - 1].captionHe).toContain('התשובה הנכונה');
    const lastVisual = steps[steps.length - 1].visualState;
    expect(lastVisual.kind).toBe('options');
    if (lastVisual.kind === 'options') expect(lastVisual.highlightCorrect).toBe(true);
    for (const step of steps) {
      expect(step.captionHe.trim().length).toBeGreaterThan(0);
      expect(latin.test(step.captionHe)).toBe(false);
      expect(stepDuration(step)).toBeGreaterThanOrEqual(2500);
    }
  });

  it('reading questions point back to the passage clue', () => {
    const structured = buildStructuredExplanation(
      sampleQuestion({
        topicId: 'reading',
        stem: 'מה הסיפור מספר בעיקר?',
        options: [{ text: 'א' }, { text: 'ב' }, { text: 'ג' }, { text: 'ד' }],
        correctIndex: 0,
        explanation: 'כל הסיפור עוסק בניסוי.',
      }),
    );
    expect(structured.goal).toContain('בקטע');
    expect(structured.steps[0]).toContain('בקטע');
  });
});

describe('narration text', () => {
  it('rewrites math symbols as spoken Hebrew words', () => {
    const text = readableMathText('כמה זה 2 + 3 × 4 ÷ 2 − 1 = □?');
    expect(text).toContain('ועוד');
    expect(text).toContain('כפול');
    expect(text).toContain('חלקי');
    expect(text).toContain('פחות');
    expect(text).toContain('שווה');
    expect(text).toContain('המספר החסר');
    expect(text).not.toContain('×');
    expect(text).not.toContain('□');
    expect(latin.test(text)).toBe(false);
  });

  it('reads the stem and labelled options without revealing the answer', () => {
    const text = buildQuestionNarrationText(sampleQuestion());
    expect(text).toContain('תשובה א׳');
    expect(text).toContain('תשובה ב׳');
    expect(text).toContain('תשובה ד׳');
    expect(text).not.toContain('הנכונה');
    expect(latin.test(text)).toBe(false);
  });
});

describe('walkthrough durations', () => {
  it('scales with Hebrew caption length with a 2.5s floor', () => {
    expect(stepDurationMs('קצר')).toBe(2500);
    expect(stepDurationMs('א'.repeat(100))).toBe(6500);
    expect(stepDurationMs('א'.repeat(40))).toBe(2600);
  });

  it('honours an explicit duration when provided', () => {
    expect(
      stepDuration({
        stepNumber: 1,
        captionHe: 'קצר',
        durationMs: 1234,
        visualState: { kind: 'text', lines: ['דוגמה'] },
      }),
    ).toBe(1234);
  });
});
