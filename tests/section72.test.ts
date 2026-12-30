// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import DressUpPage from '../src/pages/DressUpPage';
import Mascot from '../src/components/Mascot';
import {
  getBearOutfit,
  recordGameLevel,
  setBearOutfit,
} from '../src/lib/storage';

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

function renderEl(el: React.ReactElement) {
  act(() => {
    root.render(React.createElement(MemoryRouter, null, el));
  });
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function findByLabel(label: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('button')].find(
    (b) => b.getAttribute('aria-label') === label,
  ) as HTMLButtonElement | undefined;
}

describe('§72 dress-up persistence', () => {
  it('selecting fur, hat and glasses saves to karni.v1.bearOutfit and renders layers', () => {
    setBearOutfit({ fur: 'honey', hat: 'propeller', accessory: 'smart', shirt: 'royal-kit', pants: 'royal-kit', glasses: 'smart', outfit: 'race' });
    expect(JSON.parse(localStorage.getItem('karni.v1.bearOutfit') ?? '{}')).toMatchObject({
      fur: 'honey',
      hat: 'propeller',
      glasses: 'smart',
      outfit: 'race',
    });
    expect(getBearOutfit().fur).toBe('honey');

    renderEl(React.createElement(Mascot, { mood: 'happy' }));
    const mascot = container.querySelector('.mascot');
    expect(mascot?.getAttribute('data-fur')).toBe('honey');
    expect(mascot?.getAttribute('data-hat')).toBe('propeller');
    expect(mascot?.getAttribute('data-accessory')).toBe('smart');
    // §74: old 'race' shirt migrated to the royal kit shirt.
    expect(mascot?.getAttribute('data-shirt')).toBe('royal-kit');
    expect(mascot?.querySelector('[data-accessory="hat-propeller"]')).toBeTruthy();
    expect(mascot?.querySelector('[data-accessory="glasses-smart"]')).toBeTruthy();
    expect(mascot?.querySelector('[data-accessory="shirt-royal-kit"]')).toBeTruthy();
    expect(mascot?.querySelector('[data-accessory="pants-royal-kit"]')).toBeTruthy();
  });

  it('locked accessories stay unselectable below their star threshold', () => {
    renderEl(React.createElement(DressUpPage));
    click(
      [...container.querySelectorAll('button')].find(
        (b) => (b.textContent ?? '').trim() === 'כובעים',
      ),
    );
    const crown = findByLabel('כתר זהב');
    expect(crown).toBeTruthy();
    expect(crown?.disabled).toBe(true);
    expect(crown?.textContent).toContain('נפתח ב-30 כוכבים');
    // Starter items are usable immediately: back to fur, pick honey.
    click(
      [...container.querySelectorAll('button')].find(
        (b) => (b.textContent ?? '').trim() === 'צבע פרווה',
      ),
    );
    click(findByLabel('דבש זהוב'));
    // Draft applies on save; the button is enabled and selects the fur.
    expect(findByLabel('דבש זהוב')?.className).toContain('selected');
  });

  it('earning stars unlocks the crown', () => {
    recordGameLevel('mathRace', 1, 3, 100);
    for (let i = 0; i < 10; i += 1) {
      recordGameLevel('mathRace', 1, 3, 100);
    }
    // 33 stars total recorded across attempts (stars capped per level,
    // plays counted separately) — use several levels to pass 30.
    for (const g of ['series', 'analogies', 'words', 'memory', 'oddOne', 'shapes', 'ladder'] as const) {
      recordGameLevel(g, 1, 3, 100);
      recordGameLevel(g, 2, 3, 100);
    }
    act(() => root.unmount());
    root = createRoot(container);
    renderEl(React.createElement(DressUpPage));
    // Switch to hats tab.
    const hatsTab = [...container.querySelectorAll('button')].find(
      (b) => b.textContent?.trim() === 'כובעים',
    );
    click(hatsTab);
    const crown = findByLabel('כתר זהב');
    expect(crown?.disabled).toBe(false);
  });
});
