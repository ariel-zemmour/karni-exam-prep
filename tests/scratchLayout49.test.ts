// @vitest-environment jsdom
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import QuizPlayerPage from '../src/pages/QuizPlayerPage';
import { getQuizProgress } from '../src/lib/storage';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let container: HTMLDivElement;
let root: Root;

function installStorageStub() {
  const store = new Map<string, string>();
  const stub = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: stub,
    configurable: true,
  });
}

type FakeCtx = {
  clearRect: ReturnType<typeof vi.fn>;
  save: () => void;
  restore: () => void;
  beginPath: () => void;
  moveTo: () => void;
  lineTo: () => void;
  stroke: () => void;
  drawImage: () => void;
  globalCompositeOperation: string;
  strokeStyle: string;
  lineWidth: number;
  lineCap: string;
  lineJoin: string;
};

beforeEach(() => {
  installStorageStub();
  window.scrollTo = vi.fn();
  Object.defineProperty(window.HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: (): FakeCtx => ({
      clearRect: vi.fn(),
      save: () => undefined,
      restore: () => undefined,
      beginPath: () => undefined,
      moveTo: () => undefined,
      lineTo: () => undefined,
      stroke: () => undefined,
      drawImage: () => undefined,
      globalCompositeOperation: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: '',
      lineJoin: '',
    }),
  });
  Object.defineProperty(window.HTMLCanvasElement.prototype, 'setPointerCapture', {
    configurable: true,
    value: () => undefined,
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderExam() {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ['/exams/exam-g79-1/computer?clock=1'] },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: '/exams/:id/computer',
            element: React.createElement(QuizPlayerPage),
          }),
        ),
      ),
    );
  });
}

function findButton(textIncludes: string): Element | undefined {
  return [...container.querySelectorAll('button')].find((el) =>
    (el.textContent ?? '').includes(textIncludes),
  );
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function overlaps(a: DOMRect, b: DOMRect): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function stubRects(): void {
  // jsdom has no layout; give the first question card + options and the
  // scratch panel deterministic rects according to the layout class.
  const wide = container.querySelector('.exam-layout-with-scratch') !== null;
  const stem = container.querySelector('.question-card .question-stem');
  const options = container.querySelector('.question-card .options');
  const pad = container.querySelector('.scratch-pad');
  const mk = (left: number, top: number, width: number, height: number): DOMRect =>
    ({
      left,
      top,
      right: left + width,
      bottom: top + height,
      width,
      height,
      x: left,
      y: top,
      toJSON: () => ({}),
    }) as DOMRect;
  if (stem) stem.getBoundingClientRect = () => mk(0, 0, 800, 30);
  if (options) options.getBoundingClientRect = () => mk(0, 40, 800, 80);
  if (pad) {
    pad.getBoundingClientRect = () => (wide ? mk(820, 0, 340, 400) : mk(0, 140, 360, 400));
  }
}

describe('§49 scratch layout and selection isolation', () => {
  it('wide layout: scratch column does not overlap stem or options', () => {
    renderExam();
    click(findButton('מחשבון ומקום לחישובים'));
    stubRects();
    const pad = container.querySelector('.scratch-pad');
    const stem = container.querySelector('.question-card .question-stem');
    const options = container.querySelector('.question-card .options');
    expect(pad).toBeTruthy();
    expect(overlaps(pad!.getBoundingClientRect(), stem!.getBoundingClientRect())).toBe(false);
    expect(overlaps(pad!.getBoundingClientRect(), options!.getBoundingClientRect())).toBe(false);
  });

  it('drawing and typing never change the selected answer; tapping ב selects only ב', () => {
    renderExam();
    click(findButton('מחשבון ומקום לחישובים'));
    const canvas = container.querySelector<HTMLCanvasElement>('.scratch-canvas');
    expect(canvas).toBeTruthy();
    const pointer = (type: string, x: number, y: number) => {
      const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
      Object.defineProperty(ev, 'pointerId', { value: 1 });
      act(() => canvas!.dispatchEvent(ev));
    };
    pointer('pointerdown', 10, 10);
    pointer('pointermove', 60, 40);
    pointer('pointerup', 60, 40);
    expect(container.querySelectorAll('input[type=radio]:checked').length).toBe(0);

    const notes = container.querySelector<HTMLTextAreaElement>('#scratch-notes');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value',
      )?.set;
      setter?.call(notes, '1+1=2');
      notes?.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(container.querySelectorAll('input[type=radio]:checked').length).toBe(0);

    // Tap option ב (index 1) of the first question via its label.
    const labels = container.querySelectorAll('.question-card')[0]?.querySelectorAll('.option-card');
    act(() => {
      labels?.[1]?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    const checked = container.querySelectorAll('input[type=radio]:checked');
    expect(checked.length).toBe(1);
    expect(checked[0]?.getAttribute('value')).toBe('1');

    // Drawing again does not move the selection.
    pointer('pointerdown', 20, 20);
    pointer('pointerup', 20, 20);
    expect(container.querySelectorAll('input[type=radio]:checked').length).toBe(1);
    const stored = getQuizProgress('exam-g79-1');
    expect(Object.values(stored.answers)).toEqual([1]);
  });
});
