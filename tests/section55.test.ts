// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import HomePage from '../src/pages/HomePage';
import SettingsPage from '../src/pages/SettingsPage';
import { getSiteTrack, setSiteTrack } from '../src/lib/storage';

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
  window.scrollTo = vi.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

function renderHome() {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(HomePage),
      ),
    );
  });
}

function switchButton(): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('.track-switch-box button')][0] as
    | HTMLButtonElement
    | undefined;
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

describe('§55 home switch box', () => {
  it('Karni view: one box top-left with the gifted switch text and a לחצו כאן button', () => {
    renderHome();
    const boxes = container.querySelectorAll('.track-switch-box');
    expect(boxes.length).toBe(1);
    expect(boxes[0]?.textContent).toContain('אתם מתכוננים למבחן המחוננים? לחצו כאן');
    const btn = switchButton();
    expect(btn?.textContent).toBe('לחצו כאן');
    expect(btn?.getAttribute('aria-label')).toBe(
      'אתם מתכוננים למבחן המחוננים? לחצו כאן',
    );
    // §55.2: middle heading, no "אתם", no old subtitle/process in Karni view.
    expect(container.querySelector('h1')?.textContent).toBe(
      'מתכוננים למבחני המחוננים',
    );
    expect(container.textContent).not.toContain('האתר מיועד לתלמידים שמתקבלים');
    expect(container.querySelector('.process-section')).toBeNull();
    expect(container.textContent).not.toContain('חזרה לדף הכללי');
  });

  it('pressing the box button switches to the Gifted view: box text flips and the process section appears', () => {
    renderHome();
    click(switchButton());
    expect(getSiteTrack()).toBe('lev');
    const boxes = container.querySelectorAll('.track-switch-box');
    expect(boxes.length).toBe(1);
    expect(boxes[0]?.textContent).toContain('אתם מתכוננים למבחן קרני? לחצו כאן');
    expect(switchButton()?.getAttribute('aria-label')).toBe(
      'אתם מתכוננים למבחן קרני? לחצו כאן',
    );
    expect(container.querySelector('h1')?.textContent).toBe(
      'מתכוננים למבחני המחוננים',
    );
    const process = container.querySelector('.process-section');
    expect(process?.querySelector('h2')?.textContent).toBe('איך מתקבלים?');
    expect(process?.querySelectorAll('ol li').length).toBe(3);
    expect(process?.textContent).toContain('הכנה לא מבטיחה קבלה. זה תרגול בלבד.');
    // §62: the Gifted set has real content; no placeholder anywhere.
    expect(container.textContent).not.toContain('התוכן יתווסף בקרוב');
    expect(container.textContent).not.toContain('בקרוב');
  });

  it('pressing the box button in the Gifted view returns to the Karni view', () => {
    setSiteTrack('lev');
    renderHome();
    expect(container.querySelector('.process-section')).toBeTruthy();
    click(switchButton());
    expect(getSiteTrack()).toBe('general');
    expect(container.querySelector('.track-switch-box')?.textContent).toContain(
      'אתם מתכוננים למבחן המחוננים? לחצו כאן',
    );
    expect(container.querySelector('.process-section')).toBeNull();
  });

  it('the choice survives a reload (fresh mount reads karni.v1.settings.track)', () => {
    setSiteTrack('lev');
    act(() => root.unmount());
    root = createRoot(container);
    renderHome();
    expect(getSiteTrack()).toBe('lev');
    expect(container.querySelector('.track-switch-box')?.textContent).toContain(
      'אתם מתכוננים למבחן קרני? לחצו כאן',
    );
    expect(container.querySelector('.process-section')).toBeTruthy();
  });
});

describe('§55.3 settings page shows the current view', () => {
  it('shows מבחן קרני by default and מבחני המחוננים after switching', () => {
    act(() => {
      root.render(
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(SettingsPage),
        ),
      );
    });
    expect(container.textContent).toContain('תצוגת האתר');
    expect(container.textContent).toContain('מבחן קרני');
    const giftedBtn = [...container.querySelectorAll('button')].find(
      (b) => b.textContent?.includes('מבחני המחוננים'),
    );
    expect(giftedBtn).toBeTruthy();
    click(giftedBtn);
    expect(getSiteTrack()).toBe('lev');
  });
});
