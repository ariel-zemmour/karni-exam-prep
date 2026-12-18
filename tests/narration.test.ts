// @vitest-environment jsdom
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import VideoPlayer from '../src/components/VideoPlayer';
import { getVideo } from '../src/data/videos';
import { he } from '../src/i18n/he';
import {
  emitStorageChange,
  getSettingsVolume,
  setNarrationEnabled,
  setSettingsVolume,
} from '../src/lib/storage';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

class FakeUtterance {
  text: string;
  lang = '';
  voice: unknown = null;
  rate = 1;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

const spoken: FakeUtterance[] = [];
const speakSpy = vi.fn((u: FakeUtterance) => {
  spoken.push(u);
});
const cancelSpy = vi.fn();

function installSpeechStub() {
  const synthesis = {
    getVoices: () => [{ lang: 'he-IL', name: 'Fake Hebrew', default: true, localService: true, voiceURI: 'fake' }],
    speak: speakSpy,
    cancel: cancelSpy,
    pause: () => undefined,
    resume: () => undefined,
    pending: false,
    speaking: false,
    paused: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    onvoiceschanged: null,
  };
  Object.defineProperty(window, 'speechSynthesis', {
    value: synthesis,
    configurable: true,
  });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    value: FakeUtterance,
    configurable: true,
  });
}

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

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  installStorageStub();
  installSpeechStub();
  spoken.length = 0;
  speakSpy.mockClear();
  cancelSpy.mockClear();
  window.scrollTo = vi.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  if (root) act(() => root.unmount());
  container?.remove();
});

function renderPlayer() {
  const video = getVideo('site-tour');
  if (!video) throw new Error('site-tour video missing');
  act(() => {
    root.render(React.createElement(VideoPlayer, { video }));
  });
}

function findButtonByLabel(label: string): Element | undefined {
  return [...container.querySelectorAll('button')].find(
    (el) => el.getAttribute('aria-label') === label,
  );
}

function click(el: Element | undefined) {
  if (!el) throw new Error('button not found');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function clickPlay() {
  click(findButtonByLabel(he.videos.player.play));
}

describe('§40 narration controlled only by the settings toggle', () => {
  it('setting OFF: playing creates no speech, captions still show, slider disabled with label', () => {
    setNarrationEnabled(false);
    renderPlayer();
    clickPlay();
    expect(speakSpy).not.toHaveBeenCalled();
    expect(container.querySelector('.video-captions')).toBeTruthy();
    const slider = container.querySelector<HTMLInputElement>('input[type=range][aria-label="הקריינות כבויה בהגדרות"]');
    expect(slider).toBeTruthy();
    expect(slider?.disabled).toBe(true);
    expect(container.textContent).toContain('הקריינות כבויה בהגדרות');
  });

  it('setting ON: a narrated scene speaks, and the volume slider changes its level', () => {
    setNarrationEnabled(true);
    setSettingsVolume(40);
    renderPlayer();
    clickPlay();
    expect(speakSpy).toHaveBeenCalled();
    expect(spoken[0]?.volume).toBeCloseTo(0.4);

    const slider = container.querySelector<HTMLInputElement>(
      'input[type=range][aria-label="עוצמת קול"]',
    );
    expect(slider).toBeTruthy();
    expect(slider?.disabled).toBe(false);
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value',
      )?.set;
      setter?.call(slider, '0.8');
      slider?.dispatchEvent(new Event('input', { bubbles: true }));
      slider?.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(getSettingsVolume()).toBe(80);
  });

  it('ON to OFF during playback stops spoken audio within the same tick, captions continue', () => {
    setNarrationEnabled(true);
    renderPlayer();
    clickPlay();
    expect(speakSpy).toHaveBeenCalled();
    const cancelsBefore = cancelSpy.mock.calls.length;
    act(() => {
      setNarrationEnabled(false);
      emitStorageChange();
    });
    expect(cancelSpy.mock.calls.length).toBeGreaterThan(cancelsBefore);
    expect(container.querySelector('.video-captions')).toBeTruthy();
  });

  it('the player has no narration switch of its own', () => {
    setNarrationEnabled(true);
    renderPlayer();
    const texts = [...container.querySelectorAll('button')].map((b) => b.textContent ?? '');
    expect(texts.some((t) => t.includes('הקראה בקול'))).toBe(false);
  });
});
