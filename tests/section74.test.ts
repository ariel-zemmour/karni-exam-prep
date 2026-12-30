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
  ACCESSORIES,
  FUR_COLORS,
  HATS,
  PANTS,
  SHIRTS,
} from '../src/components/BearLayers';
import { getBearOutfit, setBearOutfit } from '../src/lib/storage';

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

describe('§74 categories have at least 10 options each, Hebrew only', () => {
  it('fur/hats/accessories/shirts/pants each have ≥10 Hebrew-labeled options', () => {
    for (const defs of [FUR_COLORS, HATS, ACCESSORIES, SHIRTS, PANTS]) {
      expect(defs.length).toBeGreaterThanOrEqual(10);
      for (const d of defs) {
        expect(/[A-Za-z]/.test(d.labelHe)).toBe(false);
      }
    }
    expect(SHIRTS.map((s) => s.labelHe)).toContain('חולצת כדורגל מלכותית');
    expect(PANTS.map((p) => p.labelHe)).toContain('מכנסי כדורגל מלכותיים');
    // Royal kit is a starter (0 stars) in both slots (§74.5).
    expect(SHIRTS.find((s) => s.id === 'royal-kit')?.starCost).toBe(0);
    expect(PANTS.find((p) => p.id === 'royal-kit')?.starCost).toBe(0);
  });
});

describe('§74.2 thumbnails on every card', () => {
  it('every tab renders SVG thumbnails, no text-only cards', () => {
    renderEl(React.createElement(DressUpPage));
    const tabs = ['צבע פרווה', 'כובעים', 'משקפיים ואביזרים', 'חולצות', 'מכנסיים'];
    for (const label of tabs) {
      const tabBtn = [...container.querySelectorAll('button')].find(
        (b) => (b.textContent ?? '').trim() === label,
      );
      expect(tabBtn).toBeTruthy();
      click(tabBtn);
      const items = container.querySelectorAll('.dressup-item');
      expect(items.length).toBeGreaterThanOrEqual(10);
      for (const item of items) {
        expect(item.querySelector('svg.dressup-thumb')).toBeTruthy();
      }
    }
  });
});

describe('§74.4/§74.5 royal kit equips immediately and renders layers', () => {
  it('equipping royal shirt + shorts updates storage and renders both layers', () => {
    renderEl(React.createElement(DressUpPage));
    click(
      [...container.querySelectorAll('button')].find(
        (b) => (b.textContent ?? '').trim() === 'חולצות',
      ),
    );
    const shirtBtn = [...container.querySelectorAll('button')].find((b) =>
      b.getAttribute('aria-label') === 'חולצת כדורגל מלכותית',
    );
    expect(shirtBtn).toBeTruthy();
    expect((shirtBtn as HTMLButtonElement).disabled).toBe(false);
    click(shirtBtn);
    click(
      [...container.querySelectorAll('button')].find(
        (b) => (b.textContent ?? '').trim() === 'מכנסיים',
      ),
    );
    const pantsBtn = [...container.querySelectorAll('button')].find((b) =>
      b.getAttribute('aria-label') === 'מכנסי כדורגל מלכותיים',
    );
    expect(pantsBtn).toBeTruthy();
    expect((pantsBtn as HTMLButtonElement).disabled).toBe(false);
    click(pantsBtn);
    const saveBtn = [...container.querySelectorAll('button')].find((b) =>
      (b.textContent ?? '').includes('שמור תלבושת'),
    );
    click(saveBtn);
    expect(getBearOutfit().shirt).toBe('royal-kit');
    expect(getBearOutfit().pants).toBe('royal-kit');
    const saved = JSON.parse(localStorage.getItem('karni.v1.bearOutfit') ?? '{}');
    expect(saved.shirt).toBe('royal-kit');
    expect(saved.pants).toBe('royal-kit');

    act(() => root.unmount());
    root = createRoot(container);
    renderEl(React.createElement(Mascot, { mood: 'happy' }));
    const mascot = container.querySelector('.mascot');
    expect(mascot?.getAttribute('data-fullbody')).toBe('true');
    expect(mascot?.getAttribute('data-shirt')).toBe('royal-kit');
    expect(mascot?.getAttribute('data-pants')).toBe('royal-kit');
    expect(mascot?.querySelector('[data-accessory="shirt-royal-kit"]')).toBeTruthy();
    expect(mascot?.querySelector('[data-accessory="pants-royal-kit"]')).toBeTruthy();
  });

  it('old §72 saves migrate (glasses→accessory, outfit→shirt, race→royal pants)', () => {
    localStorage.setItem(
      'karni.v1.bearOutfit',
      JSON.stringify({ fur: 'honey', hat: 'crown', glasses: 'smart', outfit: 'race' }),
    );
    const migrated = getBearOutfit();
    expect(migrated.fur).toBe('honey');
    expect(migrated.hat).toBe('crown');
    expect(migrated.accessory).toBe('smart');
    expect(migrated.shirt).toBe('royal-kit');
    expect(migrated.pants).toBe('royal-kit');
    setBearOutfit(migrated);
    expect(migrated.shirt).toBe('royal-kit');
  });
});
