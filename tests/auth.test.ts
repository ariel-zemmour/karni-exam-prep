// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import ProfileButton from '../src/components/ProfileButton';
import {
  deleteLocalProfileData,
  getAuthProfile,
  setAuthProfile,
  validateProfileName,
} from '../src/auth/profile';
import {
  confirmProgressImport,
  shouldOfferImport,
} from '../src/auth/progressSync';
import {
  getNarrationEnabled,
  getQuizProgress,
  saveQuizProgress,
  setNarrationEnabled,
} from '../src/lib/storage';
import type { AuthProfile } from '../src/auth/types';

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

const baseProfile: AuthProfile = {
  id: 'user-1',
  email: 'parent@example.com',
  provider: 'email',
  name: 'דנה',
  avatarId: 'bear-03',
  pictureDataUrl: null,
  role: 'child',
  ageGroup: '7-8',
  setupComplete: true,
  createdAt: 1700000000000,
  importedProgress: false,
};

beforeEach(() => {
  installStorageStub();
});

describe('§23 profile name rules', () => {
  it('enforces 2–20 chars, letters/spaces/hyphens only', () => {
    expect(validateProfileName('דנה')).toBe(true);
    expect(validateProfileName('דנה-לי')).toBe(true);
    expect(validateProfileName('א')).toBe(false);
    expect(validateProfileName('א'.repeat(21))).toBe(false);
    expect(validateProfileName('דנה!')).toBe(false);
    expect(validateProfileName('דנה_לי')).toBe(false);
    expect(validateProfileName('  ')).toBe(false);
  });
});

function renderCircle(): string {
  return renderToString(
    React.createElement(MemoryRouter, null, React.createElement(ProfileButton)),
  );
}

describe('§23 profile circle states', () => {
  it('signed out shows the question-mark silhouette', () => {
    const html = renderCircle();
    expect(html).toContain('profile-question-mark');
    expect(html).toContain('profile-circle');
    expect(html).toContain('פרופיל');
  });

  it('signed in shows the chosen avatar (never a broken icon)', () => {
    setAuthProfile(baseProfile);
    const html = renderCircle();
    expect(html).toContain('bear-03');
    expect(html).not.toContain('profile-question-mark');
  });
});

describe('§23 progress import choice', () => {
  it('offers import once and imports nothing without confirmation', async () => {
    saveQuizProgress('sheet-combined-1', { checked: true, completed: true, best: 90 });
    setAuthProfile(baseProfile);
    expect(shouldOfferImport()).toBe(true);

    await confirmProgressImport(false);
    expect(shouldOfferImport()).toBe(false);
    expect(getQuizProgress('sheet-combined-1').completed).toBe(false);
  });

  it('marks imported after a confirmed sync', async () => {
    saveQuizProgress('sheet-combined-1', { checked: true, completed: true });
    setAuthProfile(baseProfile);
    const fetchMock = vi.fn(async (_url: unknown, _init?: unknown) =>
      new Response(JSON.stringify({ progress: {}, conflicts: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    await confirmProgressImport(true);
    expect(getAuthProfile()?.importedProgress).toBe(true);
    expect(fetchMock.mock.calls.some((c) => String(c[0]).includes('/api/profile/progress'))).toBe(true);
    vi.unstubAllGlobals();
  });
});

describe('§23 local account deletion', () => {
  it('removes the profile and its progress but keeps settings', () => {
    saveQuizProgress('sheet-combined-1', { checked: true, completed: true });
    setAuthProfile(baseProfile);
    setNarrationEnabled(false);

    deleteLocalProfileData();

    expect(getAuthProfile()).toBeNull();
    expect(getQuizProgress('sheet-combined-1').completed).toBe(false);
    expect(getNarrationEnabled()).toBe(false);
  });
});
