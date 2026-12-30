// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import Layout from '../src/components/Layout';
import GamesHubPage from '../src/pages/GamesHubPage';
import Mascot from '../src/components/Mascot';
import {
  getBearOutfit,
  getTotalStarsBothTracks,
  recordGameLevel,
  setBearOutfit,
  setSiteTrack,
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

describe('§73.1 character button next to profile circle', () => {
  it('renders adjacent to the profile circle with Hebrew label and a bear preview', () => {
    renderEl(React.createElement(Layout));
    const btn = container.querySelector('.character-edit-btn');
    const profile = container.querySelector('.topbar-profile');
    expect(btn).toBeTruthy();
    expect(profile).toBeTruthy();
    expect(btn?.getAttribute('aria-label')).toBe('עריכת הדמות');
    expect(btn?.getAttribute('title')).toBe('עריכת הדמות');
    expect(btn?.getAttribute('href')?.endsWith('/dressup')).toBe(true);
    expect(btn?.textContent).toContain('הדמות שלי');
    expect(btn?.querySelector('.mascot')).toBeTruthy();
    // Adjacent: both live in the same header row, button before profile.
    const header = container.querySelector('.topbar');
    expect(header?.contains(btn as Node)).toBe(true);
    expect(header?.contains(profile as Node)).toBe(true);
    const headerChildren = header ? [...header.children] : [];
    expect(headerChildren.indexOf(btn?.parentElement as Element)).toBeLessThan(
      headerChildren.indexOf(profile as Element),
    );
  });
});

describe('§73.2 one shared bear across tracks', () => {
  it('customizing in Karni then switching to Gifted keeps the exact same bear', () => {
    setSiteTrack('general');
    setBearOutfit({ fur: 'sky', hat: 'crown', accessory: 'cape', shirt: 'lab', pants: 'classic', glasses: 'cape', outfit: 'lab' });
    renderEl(React.createElement(Mascot, { mood: 'happy' }));
    const karniMascot = container.querySelector('.mascot');
    expect(karniMascot?.getAttribute('data-fur')).toBe('sky');
    expect(karniMascot?.getAttribute('data-hat')).toBe('crown');

    act(() => setSiteTrack('lev'));
    expect(getBearOutfit()).toMatchObject({
      fur: 'sky',
      hat: 'crown',
      accessory: 'cape',
      shirt: 'lab',
      pants: 'classic',
    });
    act(() => root.unmount());
    root = createRoot(container);
    renderEl(React.createElement(Mascot, { mood: 'happy' }));
    const giftedMascot = container.querySelector('.mascot');
    expect(giftedMascot?.getAttribute('data-fur')).toBe('sky');
    expect(giftedMascot?.getAttribute('data-hat')).toBe('crown');
    expect(giftedMascot?.getAttribute('data-accessory')).toBe('cape');
    expect(giftedMascot?.getAttribute('data-shirt')).toBe('lab');
    expect(container.querySelector('[data-accessory="hat-crown"]')).toBeTruthy();
  });

  it('total stars sum across both tracks', () => {
    setSiteTrack('general');
    recordGameLevel('mathRace', 1, 2, 80);
    expect(getTotalStarsBothTracks()).toBe(2);
    setSiteTrack('lev');
    recordGameLevel('mathRace', 1, 3, 100);
    expect(getTotalStarsBothTracks()).toBe(5);
    setSiteTrack('general');
    expect(getTotalStarsBothTracks()).toBe(5);
  });

  it('bearOutfit is a single global key (no track suffix)', () => {
    setBearOutfit({ fur: 'polar', hat: 'none', accessory: 'none', shirt: 'classic', pants: 'classic' });
    const keys = Object.keys(localStorage);
    // The stub's key() isn't used by storage helpers; check the raw store via getItem.
    expect(localStorage.getItem('karni.v1.bearOutfit')).toContain('polar');
    expect(localStorage.getItem('karni.v1.bearOutfit.karni')).toBeNull();
    expect(localStorage.getItem('karni.v1.bearOutfit.gifted')).toBeNull();
    void keys;
    // Games hub still renders with the shared bear guide.
    renderEl(React.createElement(GamesHubPage));
    expect(container.querySelector('.bear-guide .mascot')).toBeTruthy();
  });
});
