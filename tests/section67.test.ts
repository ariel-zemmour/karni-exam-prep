// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import Layout from '../src/components/Layout';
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

function renderLayout() {
  act(() => {
    root.render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(Layout),
      ),
    );
  });
}

describe('§67 sidebar active-track badge', () => {
  it('shows "מסלול: קרני" in the Karni view directly under the brand', () => {
    setSiteTrack('general');
    renderLayout();
    const badge = container.querySelector('.track-badge');
    expect(badge).toBeTruthy();
    expect(badge?.textContent).toBe('מסלול: קרני');
    expect(badge?.getAttribute('aria-label')).toBe('מסלול פעיל: קרני');
    expect(badge?.className).toContain('karni');
    const brand = container.querySelector('.brand');
    expect(brand).toBeTruthy();
    // Badge comes after the brand in the sidebar.
    const sidebar = container.querySelector('.sidebar');
    const children = sidebar ? [...sidebar.children] : [];
    const brandIdx = children.indexOf(brand as Element);
    const badgeIdx = children.indexOf(badge as Element);
    expect(badgeIdx).toBeGreaterThan(brandIdx);
  });

  it('updates immediately to "מסלול: מחוננים" when switched to gifted', () => {
    setSiteTrack('general');
    renderLayout();
    expect(container.querySelector('.track-badge')?.textContent).toBe('מסלול: קרני');
    act(() => setSiteTrack('lev'));
    expect(getSiteTrack()).toBe('lev');
    const badge = container.querySelector('.track-badge');
    expect(badge?.textContent).toBe('מסלול: מחוננים');
    expect(badge?.getAttribute('aria-label')).toBe('מסלול פעיל: מחוננים');
    expect(badge?.className).toContain('gifted');
  });

  it('badge text has no Latin letters', () => {
    setSiteTrack('lev');
    renderLayout();
    const badge = container.querySelector('.track-badge');
    expect(/[A-Za-z]/.test(badge?.textContent ?? '')).toBe(false);
    expect(/[A-Za-z]/.test(badge?.getAttribute('aria-label') ?? '')).toBe(false);
  });
});
