// @vitest-environment jsdom
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import GenericGame from '../src/games/GenericGame';
import GameReview from '../src/games/GameReview';
import RaceGame, { RACE_COMPUTER_TIME_SECONDS } from '../src/games/RaceGame';
import { buildGameQuestions } from '../src/games/questions';
import { GAME_FEEDBACK, feedbackDelayMs } from '../src/config/games';
import type { GameEndResult, ReviewEntry } from '../src/games/meta';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

function clickButton(el: Element) {
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('§20 revised feedback delay config', () => {
  it('never goes below the 0.8s floor, even in fast mode', () => {
    expect(feedbackDelayMs(true, false)).toBe(GAME_FEEDBACK.correctMs);
    expect(feedbackDelayMs(false, false)).toBe(GAME_FEEDBACK.wrongMs);
    expect(feedbackDelayMs(true, true)).toBeGreaterThanOrEqual(800);
    expect(feedbackDelayMs(false, true)).toBeGreaterThanOrEqual(800);
    expect(feedbackDelayMs(true, true)).toBeLessThan(feedbackDelayMs(true, false));
  });
});

describe('§20 revised immediate mark and auto-advance', () => {
  it('shows ✓ צדקת! on the chosen option, then auto-advances after the delay', () => {
    const questions = buildGameQuestions('series', 1, 7);
    let endResult: GameEndResult | null = null;
    act(() => {
      root.render(
        React.createElement(GenericGame, {
          questions,
          paused: false,
          onEnd: (r: GameEndResult) => {
            endResult = r;
          },
        }),
      );
    });

    const options = container.querySelectorAll('.game-option');
    clickButton(options[questions[0].correctIndex]);

    // Within the same frame: mark visible, still on question 1, no explanation.
    const marked = container.querySelector('.game-option.is-correct');
    expect(marked?.textContent).toContain('✓');
    expect(marked?.textContent).toContain('צדקת!');
    expect(container.querySelector('.feedback-box')).toBeNull();
    expect(container.querySelector('.question-stem')?.textContent).toBe(questions[0].stem);
    expect(container.textContent).not.toContain('הבא');

    advance(feedbackDelayMs(true, false));
    expect(container.querySelector('.question-stem')?.textContent).toBe(questions[1].stem);
    expect(endResult).toBeNull();
  });

  it('shows ✗ לא נכון on a wrong pick without highlighting the correct option', () => {
    const questions = buildGameQuestions('series', 1, 7);
    act(() => {
      root.render(
        React.createElement(GenericGame, {
          questions,
          paused: false,
          onEnd: () => undefined,
        }),
      );
    });
    const wrongIndex = (questions[0].correctIndex + 1) % 4;
    clickButton(container.querySelectorAll('.game-option')[wrongIndex]);

    const markedWrong = container.querySelector('.game-option.is-wrong');
    expect(markedWrong?.textContent).toContain('✗');
    expect(markedWrong?.textContent).toContain('לא נכון');
    // The correct option must NOT be highlighted during play.
    expect(container.querySelector('.game-option.is-correct')).toBeNull();
    expect(container.querySelector('.feedback-box')).toBeNull();

    // Wrong delay is longer; still advances without any click.
    advance(feedbackDelayMs(false, false));
    expect(container.querySelector('.question-stem')?.textContent).toBe(questions[1].stem);
  });

  it('a tap during the feedback delay advances immediately', () => {
    const questions = buildGameQuestions('series', 1, 7);
    act(() => {
      root.render(
        React.createElement(GenericGame, {
          questions,
          paused: false,
          onEnd: () => undefined,
        }),
      );
    });
    clickButton(container.querySelectorAll('.game-option')[questions[0].correctIndex]);
    expect(container.querySelector('.question-stem')?.textContent).toBe(questions[0].stem);

    // Tap any option during the mark: advance now, recording nothing new.
    clickButton(container.querySelectorAll('.game-option')[0]);
    expect(container.querySelector('.question-stem')?.textContent).toBe(questions[1].stem);
    expect(container.textContent).toContain('2 / 10'.split(' / ')[0] === '2' ? 'נענו' : '');
  });

  it('score matches the recorded correct answers and review is in asked order', () => {
    const questions = buildGameQuestions('series', 1, 9);
    let endResult: GameEndResult | null = null;
    act(() => {
      root.render(
        React.createElement(GenericGame, {
          questions,
          paused: false,
          onEnd: (r: GameEndResult) => {
            endResult = r;
          },
        }),
      );
    });

    const picks = questions.map((q, i) =>
      i === 1 ? (q.correctIndex + 1) % 4 : q.correctIndex,
    );
    for (const pick of picks) {
      clickButton(container.querySelectorAll('.game-option')[pick]);
      advance(1600);
    }

    expect(endResult).not.toBeNull();
    const result = endResult as unknown as GameEndResult;
    expect(result.total).toBe(10);
    expect(result.correct).toBe(9);
    expect(result.score).toBe(9 * 15);
    expect(result.review).toHaveLength(10);
    expect(result.review?.map((e) => e.stem)).toEqual(questions.map((q) => q.stem));
    expect(result.review?.[1].isCorrect).toBe(false);
    expect(result.review?.[1].selectedIndex).toBe(picks[1]);
    expect(result.review?.[0].explanation).toBe(questions[0].explanation);
  });
});

describe('§20 revised race runner', () => {
  it('moves the child runner only on correct answers; computer speed depends on difficulty', () => {
    expect(RACE_COMPUTER_TIME_SECONDS[1]).toBeGreaterThan(RACE_COMPUTER_TIME_SECONDS[2]);
    expect(RACE_COMPUTER_TIME_SECONDS[2]).toBeGreaterThan(RACE_COMPUTER_TIME_SECONDS[3]);

    const questions = buildGameQuestions('mathRace', 2, 4);
    act(() => {
      root.render(
        React.createElement(RaceGame, {
          questions,
          difficulty: 2,
          paused: false,
          onEnd: () => undefined,
        }),
      );
    });

    const childLeft = () =>
      (container.querySelector('.runner-child') as HTMLElement | null)?.style.left;
    const startLeft = childLeft();
    expect(startLeft).toContain('0%');

    // Wrong answer: mark shows, runner does not move.
    const wrongIndex = (questions[0].correctIndex + 1) % 4;
    clickButton(container.querySelectorAll('.game-option')[wrongIndex]);
    expect(container.querySelector('.game-option.is-wrong')?.textContent).toContain('✗');
    expect(childLeft()).toBe(startLeft);
    advance(feedbackDelayMs(false, false));

    // Correct answer: runner moves together with the ✓ mark.
    clickButton(container.querySelectorAll('.game-option')[questions[1].correctIndex]);
    expect(container.querySelector('.game-option.is-correct')?.textContent).toContain('✓');
    expect(childLeft()).not.toBe(startLeft);
    expect(childLeft()).toContain('10%');
  });
});

describe('§20 revised end-of-game review', () => {
  const entries: ReviewEntry[] = [
    {
      stem: 'שאלה נכונה',
      options: [{ text: 'אחת' }, { text: 'שתיים' }],
      selectedIndex: 1,
      correctIndex: 1,
      isCorrect: true,
      explanation: 'הסבר ראשון',
    },
    {
      stem: 'שאלה שגויה א',
      options: [{ text: 'אחת' }, { text: 'שתיים' }],
      selectedIndex: 0,
      correctIndex: 1,
      isCorrect: false,
      explanation: 'הסבר שני',
    },
    {
      stem: 'שאלה שגויה ב',
      childText: 'מילה שבניתי',
      correctText: 'מילה נכונה',
      isCorrect: false,
      explanation: 'הסבר שלישי',
    },
  ];

  it('lists wrong answers first with marks and explanations, and filters them', () => {
    act(() => {
      root.render(React.createElement(GameReview, { entries }));
    });
    const items = container.querySelectorAll('.game-review-item');
    expect(items).toHaveLength(3);
    expect(items[0].textContent).toContain('שאלה שגויה א');
    expect(items[0].textContent).toContain('✗');
    expect(items[0].textContent).toContain('לא נכון');
    expect(items[0].textContent).toContain('הסבר שני');
    expect(items[2].textContent).toContain('שאלה נכונה');
    expect(items[2].textContent).toContain('✓');

    const toggle = [...container.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('רק טעויות'),
    );
    expect(toggle).toBeTruthy();
    clickButton(toggle as Element);
    const filtered = container.querySelectorAll('.game-review-item');
    expect(filtered).toHaveLength(2);
    expect(container.textContent).not.toContain('שאלה נכונה');
    expect(container.textContent).toContain('מילה שבניתי');
    expect(container.textContent).toContain('מילה נכונה');
  });
});
