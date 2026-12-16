// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import ar from '../src/i18n/ar';
import en from '../src/i18n/en';
import {
  LANGUAGES,
  getCurrentLanguageCode,
  getLanguageMeta,
  he,
  heBase,
  mergeTranslations,
  setInterfaceLanguage,
} from '../src/i18n/he';
import { getStoredLanguage } from '../src/lib/storage';

beforeEach(() => {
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
});

afterEach(() => {
  setInterfaceLanguage('he');
});

describe('§22 starter language set', () => {
  it('ships six languages named in their own scripts with correct dirs', () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual(['he', 'en', 'ar', 'ru', 'fr', 'es']);
    expect(getLanguageMeta('he').dir).toBe('rtl');
    expect(getLanguageMeta('ar').dir).toBe('rtl');
    expect(getLanguageMeta('en').dir).toBe('ltr');
    expect(getLanguageMeta('ru').dir).toBe('ltr');
    expect(getLanguageMeta('fr').dir).toBe('ltr');
    expect(getLanguageMeta('es').dir).toBe('ltr');
    // Own-script names.
    expect(getLanguageMeta('ar').name).toMatch(/[\u0600-\u06FF]/);
    expect(getLanguageMeta('ru').name).toMatch(/[\u0400-\u04FF]/);
    expect(getLanguageMeta('he').name).toBe('עברית');
    // Starter translations are unreviewed until a native speaker checks them.
    for (const code of ['en', 'ar', 'ru', 'fr', 'es']) {
      expect(getLanguageMeta(code).reviewed).toBe(false);
    }
  });
});

describe('§22 language switching', () => {
  it('changing to English updates visible text and document lang/dir without reload', () => {
    setInterfaceLanguage('en');
    expect(getCurrentLanguageCode()).toBe('en');
    expect(he.nav.home).toBe(en.nav.home);
    expect(he.settings.title).toBe(en.settings.title);
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dir).toBe('ltr');
    expect(document.title).toBe(en.brand.name);
    expect(getStoredLanguage()).toBe('en');
  });

  it('changing to Arabic sets RTL', () => {
    setInterfaceLanguage('ar');
    expect(he.nav.home).toBe(ar.nav.home);
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
  });

  it('missing keys fall back to Hebrew', () => {
    const merged = mergeTranslations(heBase, { nav: { home: 'Casa' } });
    expect(merged.nav.home).toBe('Casa');
    expect(merged.nav.games).toBe((heBase as { nav: { games: string } }).nav.games);
  });

  it('switching back to Hebrew restores the source strings', () => {
    setInterfaceLanguage('fr');
    setInterfaceLanguage('he');
    expect(he.nav.home).toBe('דף הבית');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('he');
  });
});
