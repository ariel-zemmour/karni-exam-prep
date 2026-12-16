import { beforeEach, describe, expect, it } from 'vitest';
import { examConfig } from '../src/config/exam';
import {
  getCaptionsEnabled,
  getGameLevelRecord,
  getName,
  getNarrationEnabled,
  getQuizProgress,
  getReducedMotionForced,
  getSettingsVolume,
  getSoundEnabled,
  getSpeechRate,
  getSpeechRateSetting,
  migrateSettings,
  recordGameLevel,
  resetProgress,
  saveQuizProgress,
  setCaptionsEnabled,
  setName,
  setNarrationEnabled,
  setReducedMotionForced,
  setSettingsVolume,
  setSoundEnabled,
  setSpeechRateSetting,
} from '../src/lib/storage';

const PREFIX = examConfig.storage.prefix;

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

describe('§21 settings migration from old sidebar keys', () => {
  it('reads old narration/sound/speed keys into the new settings keys and leaves old keys intact', () => {
    localStorage.setItem(`${PREFIX}narrationEnabled`, 'false');
    localStorage.setItem(`${PREFIX}soundMuted`, 'true');
    localStorage.setItem(`${PREFIX}speechRateSlow`, 'true');

    migrateSettings();

    expect(localStorage.getItem(`${PREFIX}settings.narrationEnabled`)).toBe('false');
    expect(localStorage.getItem(`${PREFIX}settings.soundEnabled`)).toBe('false');
    expect(localStorage.getItem(`${PREFIX}settings.speechRate`)).toBe('"slow"');
    // Old keys untouched.
    expect(localStorage.getItem(`${PREFIX}narrationEnabled`)).toBe('false');
    expect(localStorage.getItem(`${PREFIX}soundMuted`)).toBe('true');

    expect(getNarrationEnabled()).toBe(false);
    expect(getSoundEnabled()).toBe(false);
    expect(getSpeechRateSetting()).toBe('slow');
    expect(getSpeechRate()).toBe(0.8);
  });

  it('defaults when no old keys exist and migration is idempotent', () => {
    migrateSettings();
    expect(getNarrationEnabled()).toBe(true);
    expect(getSoundEnabled()).toBe(true);
    expect(getSpeechRateSetting()).toBe('normal');

    setNarrationEnabled(false);
    migrateSettings();
    expect(getNarrationEnabled()).toBe(false);
  });
});

describe('§21 settings round-trip', () => {
  it('each toggle writes its settings key and reads back', () => {
    setNarrationEnabled(false);
    setSoundEnabled(false);
    setCaptionsEnabled(false);
    setReducedMotionForced(true);
    expect(getNarrationEnabled()).toBe(false);
    expect(getSoundEnabled()).toBe(false);
    expect(getCaptionsEnabled()).toBe(false);
    expect(getReducedMotionForced()).toBe(true);
    expect(localStorage.getItem(`${PREFIX}settings.narrationEnabled`)).toBe('false');
  });

  it('speech rate has three options mapping to playback rates', () => {
    setSpeechRateSetting('fast');
    expect(getSpeechRate()).toBe(1.25);
    setSpeechRateSetting('slow');
    expect(getSpeechRate()).toBe(0.8);
    setSpeechRateSetting('normal');
    expect(getSpeechRate()).toBe(1.0);
  });

  it('volume clamps to 0..100', () => {
    setSettingsVolume(150);
    expect(getSettingsVolume()).toBe(100);
    setSettingsVolume(-5);
    expect(getSettingsVolume()).toBe(0);
    setSettingsVolume(42);
    expect(getSettingsVolume()).toBe(42);
  });
});

describe('§21 reset clears progress only by default', () => {
  it('keeps settings and name unless the optional boxes are checked', () => {
    saveQuizProgress('sheet-combined-1', { checked: true, best: 90, completed: true });
    recordGameLevel('mathRace', 1, 3, 140);
    setName('דנה');
    setNarrationEnabled(false);
    setSettingsVolume(33);

    resetProgress({ includeSettings: false, includeName: false });
    expect(getQuizProgress('sheet-combined-1').completed).toBe(false);
    expect(getGameLevelRecord('mathRace', 1).stars).toBe(0);
    expect(getName()).toBe('דנה');
    expect(getNarrationEnabled()).toBe(false);
    expect(getSettingsVolume()).toBe(33);

    resetProgress({ includeSettings: true, includeName: true });
    expect(getName()).toBe('');
    expect(getNarrationEnabled()).toBe(true);
    expect(getSettingsVolume()).toBe(80);
  });
});
