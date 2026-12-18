// @vitest-environment jsdom
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';

vi.mock('../src/components/VideoPlayer', () => ({
  default: (props: { onEnded?: () => void }) =>
    React.createElement(
      'button',
      { type: 'button', onClick: () => props.onEnded?.() },
      'סיים סרטון',
    ),
}));

import HomePage from '../src/pages/HomePage';
import SettingsPage from '../src/pages/SettingsPage';
import { getJSON } from '../src/lib/storage';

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

beforeEach(() => {
  installStorageStub();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function render(element: React.ReactElement) {
  act(() => {
    root.render(React.createElement(MemoryRouter, null, element));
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

describe('§39 first-visit site tour panel', () => {
  it('fresh browser (no storage) shows the tour panel on the home page', () => {
    render(React.createElement(HomePage));
    expect(container.querySelector('.site-tour-panel')).toBeTruthy();
    expect(container.textContent).toContain('ברוכים הבאים! רוצים סיור קצר באתר?');
    expect(findButton('הפעל את הסיור')).toBeTruthy();
    expect(findButton('לא עכשיו')).toBeTruthy();
  });

  it('after "לא עכשיו" the flag is stored and reload does not show the panel', () => {
    render(React.createElement(HomePage));
    click(findButton('לא עכשיו'));
    expect(getJSON<boolean>('visit.seenTour', false)).toBe(true);
    expect(container.querySelector('.site-tour-panel')).toBeFalsy();

    act(() => root.unmount());
    container.innerHTML = '';
    root = createRoot(container);
    render(React.createElement(HomePage));
    expect(container.querySelector('.site-tour-panel')).toBeFalsy();
  });

  it('after the tour video plays to the end, the flag is stored', () => {
    render(React.createElement(HomePage));
    click(findButton('הפעל את הסיור'));
    click(findButton('סיים סרטון'));
    expect(getJSON<boolean>('visit.seenTour', false)).toBe(true);
    expect(container.querySelector('.site-tour-panel')).toBeFalsy();
  });

  it('settings button reopens the tour even when seen, without clearing the flag', () => {
    localStorage.setItem('karni.v1.visit.seenTour', 'true');
    render(React.createElement(SettingsPage));
    click(findButton('הצג את סיור האתר שוב'));
    expect(container.querySelector('.site-tour-panel')).toBeTruthy();
    expect(getJSON<boolean>('visit.seenTour', false)).toBe(true);
  });
});
