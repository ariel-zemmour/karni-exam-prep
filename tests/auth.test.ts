// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import AuthModal from '../src/auth/AuthModal';
import ProfilePanel from '../src/auth/ProfilePanel';
import ProfileButton from '../src/components/ProfileButton';

const ministryState = vi.hoisted(() => ({ redirectedTo: '' }));
vi.mock('../src/auth/providers/ministry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/auth/providers/ministry')>();
  return {
    ...actual,
    startMinistryRedirect: () => {
      ministryState.redirectedTo = actual.startMinistryRedirect();
      return ministryState.redirectedTo;
    },
  };
});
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
  twoFactorEnabled: false,
  seenTour: false,
  createdAt: 1700000000000,
  importedProgress: false,
};

beforeEach(() => {
  installStorageStub();
});

describe('§28 ministry option in the sign-in modal', () => {
  function renderAuthModal(initialError?: string): string {
    return renderToString(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(AuthModal, {
          open: true,
          onClose: () => undefined,
          onSignedIn: () => undefined,
          initialError: initialError ?? null,
        }),
      ),
    );
  }

  it('always shows the Ministry option between sign-up and continue-without (four options)', () => {
    const html = renderAuthModal();
    expect(html).toContain('התחברות עם אימייל');
    expect(html).toContain('יצירת חשבון עם אימייל');
    expect(html).toContain('התחברות או הרשמה דרך משרד החינוך');
    expect(html).toContain('המשך בלי חשבון');
    const signUpAt = html.indexOf('יצירת חשבון עם אימייל');
    const ministryAt = html.indexOf('התחברות או הרשמה דרך משרד החינוך');
    const continueAt = html.indexOf('המשך בלי חשבון');
    expect(ministryAt).toBeGreaterThan(signUpAt);
    expect(continueAt).toBeGreaterThan(ministryAt);
    expect(html).not.toContain('מוגדרת');
    expect(html).not.toContain('<iframe');
  });

  it('redirects via the server start endpoint (same tab to the Ministry login)', async () => {
    ministryState.redirectedTo = '';
    const { startMinistryRedirect } = await import('../src/auth/providers/ministry');
    const url = startMinistryRedirect();
    expect(url).toContain('/api/auth/ministry/start');
    expect(ministryState.redirectedTo).toBe(url);
  });

  it('shows the failed-Ministry retry message when initialError is passed', () => {
    const message = 'לא הצלחנו להתחבר דרך משרד החינוך. אפשר לנסות שוב או להתחבר באימייל.';
    const html = renderAuthModal(message);
    expect(html).toContain(message);
  });
});

describe('§29 two-step verification in the profile details', () => {
  it('shows the two-step setting (off by default), the recommendation note, and sign-out-all', () => {
    setAuthProfile(baseProfile);
    const html = renderToString(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(ProfilePanel, {
          open: true,
          onClose: () => undefined,
          onSignedOut: () => undefined,
        }),
      ),
    );
    expect(html).toContain('אימות בשני שלבים');
    expect(html).toContain('מומלץ להפעיל אימות בשני שלבים כדי להגן על החשבון והילדים שלך.');
    expect(html).toContain('כבוי');
    expect(html).toContain('התנתק מכל המכשירים');
  });
});

describe('§29 offline progress queue', () => {
  it('queues changes offline and sends them once when back online, without duplicates', async () => {
    const { syncProgress } = await import('../src/auth/progressSync');
    setAuthProfile(baseProfile);
    saveQuizProgress('sheet-combined-1', { checked: true, completed: true, best: 90 });

    const posts: { entries?: Record<string, { value: unknown }> }[] = [];
    let online = false;
    const fetchMock = vi.fn(async (url: unknown, init?: unknown) => {
      if (!online) throw new TypeError('offline');
      if (String(url).includes('/api/profile/progress')) {
        posts.push(JSON.parse(String((init as { body?: string })?.body ?? '{}')) as never);
        return new Response(JSON.stringify({ progress: {}, conflicts: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ csrfToken: 'tok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);

    // Offline: the change stays queued in localStorage.
    await expect(syncProgress()).rejects.toThrow();
    saveQuizProgress('sheet-combined-1', { checked: true, completed: true, best: 95 });

    // Back online: one flush sends the latest queued state exactly once.
    online = true;
    await syncProgress();
    expect(posts).toHaveLength(1);
    const quizzes = posts[0].entries?.quizzes?.value as Record<
      string,
      { best?: number }
    >;
    expect(quizzes?.['sheet-combined-1']?.best).toBe(95);
    vi.unstubAllGlobals();
  });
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
