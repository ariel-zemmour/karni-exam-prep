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

type CtxStub = {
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

let lastCtx: CtxStub | null = null;

function makeCtx(): CtxStub {
  const ctx: CtxStub = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    drawImage: vi.fn(),
    globalCompositeOperation: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: '',
    lineJoin: '',
  };
  lastCtx = ctx;
  return ctx;
}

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

beforeEach(() => {
  installStorageStub();
  window.scrollTo = vi.fn();
  // jsdom canvas has no 2d context; stub it.
  Object.defineProperty(window.HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => makeCtx(),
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

function renderExam(clock = true) {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        { initialEntries: [`/exams/exam-g79-1/computer?clock=${clock ? '1' : '0'}`] },
        React.createElement(
          Routes,
          null,
          React.createElement(Route, {
            path: '/exams/:id/computer',
            element: React.createElement(QuizPlayerPage),
          }),
          React.createElement(Route, {
            path: '/review/:id/computer',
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

function pointer(el: Element, type: string, x: number, y: number) {
  const ev = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  Object.defineProperty(ev, 'pointerId', { value: 1 });
  act(() => {
    el.dispatchEvent(ev);
  });
}

describe('§47 exam scratch area', () => {
  it('drawing creates a stroke, notes persist while open, and נקה clears both', () => {
    renderExam();
    click(findButton('מחשבון ומקום לחישובים'));
    const canvas = container.querySelector<HTMLCanvasElement>('.scratch-canvas');
    expect(canvas).toBeTruthy();
    pointer(canvas!, 'pointerdown', 10, 10);
    pointer(canvas!, 'pointermove', 60, 40);
    pointer(canvas!, 'pointerup', 60, 40);
    expect(lastCtx?.stroke).toHaveBeenCalled();
    expect(canvas?.dataset.hasInk).toBe('true');

    const notes = container.querySelector<HTMLTextAreaElement>('#scratch-notes');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value',
      )?.set;
      setter?.call(notes, '12 × 7 = 84');
      notes?.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(notes?.value).toContain('12 × 7 = 84');

    const clearsBefore = lastCtx?.clearRect.mock.calls.length ?? 0;
    click(findButton('נקה'));
    expect(lastCtx?.clearRect.mock.calls.length).toBeGreaterThan(clearsBefore);
    expect(notes?.value).toBe('');
    expect(canvas?.dataset.hasInk).toBe('false');
  });

  it('pause hides the scratch area and resume restores its content; ending clears it', () => {
    renderExam();
    click(findButton('מחשבון ומקום לחישובים'));
    const notes = container.querySelector<HTMLTextAreaElement>('#scratch-notes');
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLTextAreaElement.prototype,
        'value',
      )?.set;
      setter?.call(notes, 'חישוב ביניים');
      notes?.dispatchEvent(new Event('input', { bubbles: true }));
    });

    click(findButton('השהה'));
    expect(container.querySelector('.scratch-pad')).toBeFalsy();
    click(findButton('המשך'));
    const notesAfter = container.querySelector<HTMLTextAreaElement>('#scratch-notes');
    expect(notesAfter?.value).toContain('חישוב ביניים');

    // End the attempt via early finish: scratch cleared, nothing saved.
    click(findButton('השהה'));
    click(findButton('סיום מוקדם'));
    click(findButton('לבדוק בכל זאת'));
    expect(container.querySelector('.scratch-pad')).toBeFalsy();
    const stored = JSON.stringify(getQuizProgress('exam-g79-1'));
    expect(stored).not.toContain('חישוב ביניים');
  });

  it('review sheets have no scratch area', () => {
    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          { initialEntries: ['/review/sheet-combined-1/computer'] },
          React.createElement(
            Routes,
            null,
            React.createElement(Route, {
              path: '/review/:id/computer',
              element: React.createElement(QuizPlayerPage),
            }),
          ),
        ),
      );
    });
    expect(findButton('מחשבון ומקום לחישובים')).toBeUndefined();
    expect(container.querySelector('.scratch-pad')).toBeFalsy();
  });
});
