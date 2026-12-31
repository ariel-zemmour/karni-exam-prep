// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import DressUpPage from '../src/pages/DressUpPage';
import { getBearOutfit, setBearOutfit } from '../src/lib/storage';
import { containsBlockedBrand } from '../src/config/blockedBrands';
import { ACCESSORIES, HATS, PANTS, SHIRTS, SHOES } from '../src/components/BearLayers';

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

function byText(text: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('button')].find(
    (b) => (b.textContent ?? '').trim() === text,
  ) as HTMLButtonElement | undefined;
}

function byLabel(label: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll('button')].find(
    (b) => b.getAttribute('aria-label') === label,
  ) as HTMLButtonElement | undefined;
}

describe('§65.1 character picker', () => {
  it('shows all five character chips and switches preview', () => {
    renderEl(React.createElement(DressUpPage));
    for (const label of ['דובי', 'ילד', 'ילדה', 'שועל', 'רובוט']) {
      expect(byLabel(label)).toBeTruthy();
    }
    click(byLabel('ילד'));
    expect(container.querySelector('[data-character="boy"]')).toBeTruthy();
    // Fur tab disappears for humans (fur fits bear/fox only).
    expect([...container.querySelectorAll('button')].some((b) => b.textContent?.trim() === 'צבע פרווה')).toBe(false);
  });

  it('switching bear→human keeps only compatible items (no errors)', () => {
    renderEl(React.createElement(DressUpPage));
    click(byLabel('ילדה'));
    expect(container.querySelector('[data-character="girl"]')).toBeTruthy();
    // Shirts/shoes tabs exist for humans.
    expect(byText('חולצות')).toBeTruthy();
    expect(byText('נעליים')).toBeTruthy();
    click(byLabel('שועל'));
    expect(container.querySelector('[data-character="fox"]')).toBeTruthy();
  });
});

describe('§66.6 no-WebGL fallback (jsdom has no WebGL)', () => {
  it('shows the static character with the same outfit and hides rotation buttons, without a setup message', () => {
    renderEl(React.createElement(DressUpPage));
    const wrap = container.querySelector('.dressup-rotate-wrap');
    expect(wrap?.getAttribute('data-rotation')).toBe('0');
    const stage = container.querySelector('.dressup-3d-stage');
    expect(stage?.getAttribute('data-webgl')).toBe('false');
    // Same character static image with the same outfit.
    expect(container.querySelector('.dressup-preview .mascot')).toBeTruthy();
    expect(byLabel('סובב ימינה')).toBeUndefined();
    expect(byLabel('סובב שמאלה')).toBeUndefined();
    const text = container.textContent ?? '';
    expect(text).not.toMatch(/דפדפן|תלת|ממדי|WebGL|הגדרה/);
  });
});

describe('§65.3/§65.4 brands and locks', () => {
  it('no catalog label matches a blocked brand; labels are Hebrew-only', () => {
    for (const defs of [HATS, ACCESSORIES, SHIRTS, PANTS, SHOES]) {
      for (const d of defs) {
        expect(containsBlockedBrand(d.labelHe)).toBeNull();
        expect(/[A-Za-z]/.test(d.labelHe)).toBe(false);
      }
    }
    expect(containsBlockedBrand('nike shoe')).toBeTruthy();
    expect(containsBlockedBrand('חולצת פסים')).toBeNull();
  });

  it('locked items cannot be selected and show the star requirement', () => {
    renderEl(React.createElement(DressUpPage));
    click(byText('כובעים'));
    const crown = byLabel('כתר זהב');
    expect(crown).toBeTruthy();
    expect(crown?.disabled).toBe(true);
    expect(crown?.textContent).toContain('נפתח ב-30 כוכבים');
  });
});

describe('§65.5 saving', () => {
  it('"שמור תלבושת" stores character+outfit and reload restores them', () => {
    renderEl(React.createElement(DressUpPage));
    click(byLabel('ילד'));
    click(byText('חולצות'));
    click(byLabel('חולצת כדורגל מלכותית'));
    click([...container.querySelectorAll('button')].find((b) => b.textContent?.includes('שמור תלבושת')));
    expect(getBearOutfit().character).toBe('boy');
    expect(getBearOutfit().shirt).toBe('royal-kit');
    expect(JSON.parse(localStorage.getItem('karni.v1.bearOutfit') ?? '{}')).toMatchObject({
      character: 'boy',
      shirt: 'royal-kit',
    });

    act(() => root.unmount());
    root = createRoot(container);
    renderEl(React.createElement(DressUpPage));
    expect(container.querySelector('[data-character="boy"]')).toBeTruthy();
    setBearOutfit({ character: 'bear', fur: 'brown', hat: 'none', accessory: 'none', shirt: 'classic', pants: 'classic', shoes: 'classic' });
  });
});
