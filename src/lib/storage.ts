import { examConfig } from '../config/exam';
import { LEVEL_ORDER, levelIndex, levelKey } from '../games/meta';
import type { GameId } from '../games/meta';
import type { Difficulty } from '../types';

/**
 * Local-only persistence. Every access is wrapped so the app keeps working
 * when storage is unavailable (private mode, disabled cookies, quota errors).
 * Keys are versioned under a single prefix.
 */

const PREFIX = examConfig.storage.prefix;

function key(name: string): string {
  return PREFIX + name;
}

function getRaw(name: string): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(key(name));
  } catch {
    return null;
  }
}

function setRaw(name: string, value: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key(name), value);
  } catch {
    /* storage unavailable: silently continue */
  }
}

function removeRaw(name: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(key(name));
  } catch {
    /* ignore */
  }
}

export function getJSON<T>(name: string, fallback: T): T {
  const raw = getRaw(name);
  if (raw === null) return fallback;
  try {
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function setJSON(name: string, value: unknown): void {
  try {
    setRaw(name, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

export function removeStorageKey(name: string): void {
  removeRaw(name);
  emit();
}

/** Notify useSyncExternalStore subscribers after direct setJSON writes. */
export function emitStorageChange(): void {
  emit();
}

export interface QuizProgress {
  answers: Record<string, number>;
  flagged: string[];
  checked: boolean;
  best: number | null;
  last: number | null;
  completed: boolean;
  /** §46 exam pause: survives reload; the exam stays paused until resumed. */
  paused?: boolean;
  /** §46 remaining exam seconds at pause time (clock does not advance while paused). */
  pausedSecondsLeft?: number | null;
  /** §46 accumulated paused seconds, shown on the result screen. */
  totalPausedSeconds?: number;
  /** §46 current page index, restored on resume. */
  page?: number;
  updatedAt: number;
}

export interface GameRecord {
  best: number;
  plays: number;
  byDifficulty: Record<string, number>;
}

export interface ResumePointer {
  kind: 'review' | 'exam';
  id: string;
  ts: number;
}

export interface Profile {
  name: string;
}

const EMPTY_QUIZ: QuizProgress = {
  answers: {},
  flagged: [],
  checked: false,
  best: null,
  last: null,
  completed: false,
  updatedAt: 0,
};

// ---- change notifications for React (useSyncExternalStore) ----

const listeners = new Set<() => void>();
let version = 0;

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getVersion(): number {
  return version;
}

function emit(): void {
  version += 1;
  listeners.forEach((listener) => {
    try {
      listener();
    } catch {
      /* ignore */
    }
  });
}

// ---- bear outfit (§72/§74): karni.v1.bearOutfit (single global key) ----
export type CharacterId = 'bear' | 'boy' | 'girl' | 'fox' | 'robot';

export interface BearOutfit {
  /** §65.1: chosen character (bear is the §72 default). */
  character?: CharacterId;
  fur: string;
  hat: string;
  /** §74: glasses/accessory slot (was `glasses` in §72). */
  accessory: string;
  /** §74: shirt slot (was the combined `outfit`). */
  shirt: string;
  /** §74: pants slot (new). */
  pants: string;
  /** §65.1: shoes slot (new). */
  shoes?: string;
  /** Legacy *_only_* fields kept for back-compat reads/migration. */
  glasses?: string;
  outfit?: string;
}

export const DEFAULT_BEAR_OUTFIT: BearOutfit = {
  character: 'bear',
  fur: 'brown',
  hat: 'none',
  accessory: 'none',
  shirt: 'classic',
  pants: 'classic',
  shoes: 'classic',
};

const OLD_OUTFIT_TO_SHIRT: Record<string, string> = {
  none: 'classic',
  lab: 'lab',
  space: 'space',
  race: 'royal-kit',
  explorer: 'explorer',
};

export function getBearOutfit(): BearOutfit {
  const saved = getJSON<Partial<BearOutfit>>('bearOutfit', {});
  const merged: BearOutfit = { ...DEFAULT_BEAR_OUTFIT, ...saved };
  // §74.5 migration: old `glasses` → `accessory`, old `outfit` → `shirt`.
  if (!saved.accessory && saved.glasses) merged.accessory = saved.glasses;
  if (!saved.shirt && saved.outfit) {
    merged.shirt = OLD_OUTFIT_TO_SHIRT[saved.outfit] ?? 'classic';
  }
  if (!saved.pants && saved.outfit === 'race') merged.pants = 'royal-kit';
  return merged;
}

export function setBearOutfit(outfit: BearOutfit): void {
  setJSON('bearOutfit', outfit);
  emit();
}

// ---- profile ----

export function getName(): string {
  return getJSON<Profile>('profile', { name: '' }).name || '';
}

export function setName(name: string): void {
  setJSON('profile', { name: name.trim().slice(0, 40) });
  emit();
}

// ---- quizzes ----

function allQuizProgress(): Record<string, QuizProgress> {
  return getJSON<Record<string, QuizProgress>>('quizzes', {});
}

export function getQuizProgress(quizId: string): QuizProgress {
  const all = allQuizProgress();
  const rec = all[quizId];
  if (!rec) return { ...EMPTY_QUIZ };
  return {
    ...EMPTY_QUIZ,
    ...rec,
    answers: { ...(rec.answers ?? {}) },
    flagged: Array.isArray(rec.flagged) ? rec.flagged.slice() : [],
  };
}

export function saveQuizProgress(
  quizId: string,
  patch: Partial<Omit<QuizProgress, 'updatedAt'>>,
): void {
  const all = allQuizProgress();
  const current = all[quizId] ?? { ...EMPTY_QUIZ };
  all[quizId] = {
    ...current,
    ...patch,
    updatedAt: Date.now(),
  };
  setJSON('quizzes', all);
  emit();
}

export function recordQuizResult(quizId: string, percent: number): void {
  const all = allQuizProgress();
  const current = all[quizId] ?? { ...EMPTY_QUIZ };
  const best = current.best === null ? percent : Math.max(current.best, percent);
  all[quizId] = {
    ...current,
    best,
    last: percent,
    completed: true,
    updatedAt: Date.now(),
  };
  setJSON('quizzes', all);
  emit();
}

export function clearQuizProgress(quizId: string): void {
  const all = allQuizProgress();
  delete all[quizId];
  setJSON('quizzes', all);
  emit();
}

// ---- games ----

function allGames(): Record<string, GameRecord> {
  return getJSON<Record<string, GameRecord>>('games', {});
}

export function getGameRecord(gameId: string): GameRecord {
  const rec = allGames()[gameId];
  return {
    best: rec?.best ?? 0,
    plays: rec?.plays ?? 0,
    byDifficulty: { ...(rec?.byDifficulty ?? {}) },
  };
}

export function recordGameResult(
  gameId: string,
  score: number,
  difficulty: string,
): { best: number; isNewBest: boolean } {
  const all = allGames();
  const rec = all[gameId] ?? { best: 0, plays: 0, byDifficulty: {} };
  const previousBest = rec.best ?? 0;
  const isNewBest = score > previousBest;
  all[gameId] = {
    best: Math.max(previousBest, score),
    plays: (rec.plays ?? 0) + 1,
    byDifficulty: {
      ...(rec.byDifficulty ?? {}),
      [difficulty]: Math.max(rec.byDifficulty?.[difficulty] ?? 0, score),
    },
  };
  setJSON('games', all);
  emit();
  return { best: Math.max(previousBest, score), isNewBest };
}

// ---- game level map (§19.3): stars + unlocks, global level order ----

export interface GameLevelRecord {
  stars: number;
  best: number;
  plays: number;
}

function trackKeyPrefix(): string {
  // §66.3: progress is stored separately per track (karni.v1.games.*).
  try {
    return getJSON<string>('settings.track', 'general') === 'lev'
      ? 'gifted.'
      : 'karni.';
  } catch {
    return 'karni.';
  }
}

function allGameLevels(): Record<string, GameLevelRecord> {
  return getJSON<Record<string, GameLevelRecord>>('gameLevels', {});
}

function allGameLevelsForTrack(
  prefix: string,
): Record<string, GameLevelRecord> {
  const all = allGameLevels();
  const out: Record<string, GameLevelRecord> = {};
  for (const [k, v] of Object.entries(all)) {
    if (k.startsWith(prefix)) out[k.slice(prefix.length)] = v;
  }
  return out;
}

function writeGameLevelsForTrack(
  prefix: string,
  records: Record<string, GameLevelRecord>,
): void {
  const all = allGameLevels();
  for (const k of Object.keys(all)) {
    if (k.startsWith(prefix)) delete all[k];
  }
  for (const [k, v] of Object.entries(records)) {
    all[`${prefix}${k}`] = v;
  }
  setJSON('gameLevels', all);
}

export function getGameLevelRecord(
  gameId: GameId,
  difficulty: Difficulty,
): GameLevelRecord {
  const rec = allGameLevelsForTrack(trackKeyPrefix())[
    levelKey(gameId, difficulty)
  ];
  return {
    stars: rec?.stars ?? 0,
    best: rec?.best ?? 0,
    plays: rec?.plays ?? 0,
  };
}

export function getAllGameLevels(): Record<string, GameLevelRecord> {
  return allGameLevelsForTrack(trackKeyPrefix());
}

/** §73.2: total stars summed across BOTH tracks for the shared bear. */
export function getTotalStarsBothTracks(): number {
  const karni = allGameLevelsForTrack('karni.');
  const gifted = allGameLevelsForTrack('gifted.');
  const sum = (recs: Record<string, GameLevelRecord>) =>
    Object.values(recs).reduce((a, r) => a + (r?.stars ?? 0), 0);
  return sum(karni) + sum(gifted);
}

/** Record a finished level attempt; stars/best only ever grow. */
export function recordGameLevel(
  gameId: GameId,
  difficulty: Difficulty,
  stars: number,
  score: number,
): GameLevelRecord {
  const prefix = trackKeyPrefix();
  const all = allGameLevelsForTrack(prefix);
  const key = levelKey(gameId, difficulty);
  const rec = all[key] ?? { stars: 0, best: 0, plays: 0 };
  const next: GameLevelRecord = {
    stars: Math.max(rec.stars ?? 0, Math.min(3, Math.max(0, Math.round(stars)))),
    best: Math.max(rec.best ?? 0, score),
    plays: (rec.plays ?? 0) + 1,
  };
  all[key] = next;
  writeGameLevelsForTrack(prefix, all);
  emit();
  return next;
}

/** A level is unlocked when the previous level on the map has ≥1 star. */
export function isGameLevelUnlocked(
  gameId: GameId,
  difficulty: Difficulty,
): boolean {
  const index = levelIndex(gameId, difficulty);
  if (index < 0) return false;
  if (index === 0) return true;
  const previous = LEVEL_ORDER[index - 1];
  return getGameLevelRecord(previous.gameId, previous.difficulty).stars >= 1;
}

/** First unlocked level with no stars yet (the bear's current stop). */
export function getCurrentLevel(): { gameId: GameId; difficulty: Difficulty } | null {
  for (const level of LEVEL_ORDER) {
    if (!isGameLevelUnlocked(level.gameId, level.difficulty)) continue;
    if (getGameLevelRecord(level.gameId, level.difficulty).stars === 0) {
      return { gameId: level.gameId, difficulty: level.difficulty };
    }
  }
  const last = LEVEL_ORDER[LEVEL_ORDER.length - 1];
  return last ? { gameId: last.gameId, difficulty: last.difficulty } : null;
}

// ---- site settings (§21): single store under karni.v1.settings.* ----

export type SpeechRateSetting = 'slow' | 'normal' | 'fast';

const SETTINGS_PREFIX = 'settings.';

/**
 * One-time migration from the pre-§21 sidebar keys
 * (narrationEnabled / soundMuted / speechRateSlow / gameFastFeedback)
 * into the settings store. Old keys are left intact.
 */
export function migrateSettings(): void {
  try {
    if (getJSON<boolean>(`${SETTINGS_PREFIX}migrated`, false)) return;
    if (getRaw(`${SETTINGS_PREFIX}narrationEnabled`) === null) {
      setJSON(`${SETTINGS_PREFIX}narrationEnabled`, getJSON<boolean>('narrationEnabled', true));
    }
    if (getRaw(`${SETTINGS_PREFIX}soundEnabled`) === null) {
      setJSON(`${SETTINGS_PREFIX}soundEnabled`, !getJSON<boolean>('soundMuted', false));
    }
    if (getRaw(`${SETTINGS_PREFIX}speechRate`) === null) {
      setJSON(
        `${SETTINGS_PREFIX}speechRate`,
        getJSON<boolean>('speechRateSlow', false) ? 'slow' : 'normal',
      );
    }
    if (getRaw(`${SETTINGS_PREFIX}gameFastFeedback`) === null) {
      setJSON(
        `${SETTINGS_PREFIX}gameFastFeedback`,
        getJSON<boolean>('gameFastFeedback', false),
      );
    }
    setJSON(`${SETTINGS_PREFIX}migrated`, true);
    emit();
  } catch {
    /* storage unavailable: settings fall back to defaults */
  }
}

export function getNarrationEnabled(): boolean {
  migrateSettings();
  return getJSON<boolean>(`${SETTINGS_PREFIX}narrationEnabled`, true);
}

export function setNarrationEnabled(enabled: boolean): void {
  setJSON(`${SETTINGS_PREFIX}narrationEnabled`, enabled);
  emit();
}

/** Sound effects on/off (default on). */
export function getSoundEnabled(): boolean {
  migrateSettings();
  return getJSON<boolean>(`${SETTINGS_PREFIX}soundEnabled`, true);
}

export function setSoundEnabled(enabled: boolean): void {
  setJSON(`${SETTINGS_PREFIX}soundEnabled`, enabled);
  emit();
}

/** Legacy mute view over the sound setting (kept for existing callers). */
export function getSoundMuted(): boolean {
  return !getSoundEnabled();
}

export function setSoundMuted(muted: boolean): void {
  setSoundEnabled(!muted);
}

export function getSpeechRateSetting(): SpeechRateSetting {
  migrateSettings();
  const value = getJSON<string>(`${SETTINGS_PREFIX}speechRate`, 'normal');
  return value === 'slow' || value === 'fast' ? value : 'normal';
}

export function setSpeechRateSetting(rate: SpeechRateSetting): void {
  setJSON(`${SETTINGS_PREFIX}speechRate`, rate);
  emit();
}

/** Legacy slow-only view over the three-way speech-rate setting. */
export function getSpeechRateSlow(): boolean {
  return getSpeechRateSetting() === 'slow';
}

export function setSpeechRateSlow(slow: boolean): void {
  setSpeechRateSetting(slow ? 'slow' : 'normal');
}

/** §54.3/§55.3: site track switch, stored at karni.v1.settings.track. */
export type SiteTrack = 'lev' | 'general';

/** Default is the Karni (general) view (§55.3). */
export function getSiteTrack(): SiteTrack {
  return getJSON<string>(`${SETTINGS_PREFIX}track`, 'general') === 'lev'
    ? 'lev'
    : 'general';
}

export function setSiteTrack(track: SiteTrack): void {
  setJSON(`${SETTINGS_PREFIX}track`, track);
  emit();
}

/** Effective SpeechSynthesis rate for the chosen setting. */
export function getSpeechRate(): number {
  const setting = getSpeechRateSetting();
  return setting === 'slow' ? 0.8 : setting === 'fast' ? 1.25 : 1.0;
}

/** Volume 0..100 for narration and game sounds (default 80). */
export function getSettingsVolume(): number {
  migrateSettings();
  const value = getJSON<number>(`${SETTINGS_PREFIX}volume`, 80);
  return Math.min(100, Math.max(0, Math.round(Number.isFinite(value) ? value : 80)));
}

export function setSettingsVolume(volume: number): void {
  const clamped = Math.min(100, Math.max(0, Math.round(volume)));
  setJSON(`${SETTINGS_PREFIX}volume`, clamped);
  emit();
}

/** Default for video captions (the bear's speech bubble always stays). */
export function getCaptionsEnabled(): boolean {
  migrateSettings();
  return getJSON<boolean>(`${SETTINGS_PREFIX}captionsEnabled`, true);
}

export function setCaptionsEnabled(enabled: boolean): void {
  setJSON(`${SETTINGS_PREFIX}captionsEnabled`, enabled);
  emit();
}

/** Force reduced-motion behavior site-wide, on top of the OS setting. */
export function getReducedMotionForced(): boolean {
  migrateSettings();
  return getJSON<boolean>(`${SETTINGS_PREFIX}reducedMotion`, false);
}

export function setReducedMotionForced(forced: boolean): void {
  setJSON(`${SETTINGS_PREFIX}reducedMotion`, forced);
  emit();
}

/** Raw stored interface language (§22), or null when never chosen. */
export function getStoredLanguage(): string | null {
  migrateSettings();
  const value = getRaw(`${SETTINGS_PREFIX}language`);
  if (value === null) return null;
  try {
    const parsed = JSON.parse(value) as unknown;
    return typeof parsed === 'string' && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setLanguageSetting(code: string): void {
  setJSON(`${SETTINGS_PREFIX}language`, code);
  emit();
}

/** Fast feedback setting for games (§20): shorter ✓/✗ mark delays. */
export function getGameFastFeedback(): boolean {
  migrateSettings();
  return getJSON<boolean>(`${SETTINGS_PREFIX}gameFastFeedback`, false);
}

export function setGameFastFeedback(fast: boolean): void {
  setJSON(`${SETTINGS_PREFIX}gameFastFeedback`, fast);
  emit();
}

// ---- resume ----

export function setResume(pointer: ResumePointer): void {
  setJSON('resume', pointer);
  emit();
}

export function getResume(): ResumePointer | null {
  const value = getJSON<ResumePointer | null>('resume', null);
  if (!value || typeof value.id !== 'string') return null;
  return value;
}

// ---- videos ----

export interface VideoRecord {
  watched: boolean;
  position: number;
  updatedAt: number;
}

function allVideoRecords(): Record<string, VideoRecord> {
  return getJSON<Record<string, VideoRecord>>('videos', {});
}

export function getVideoRecord(videoId: string): VideoRecord {
  const rec = allVideoRecords()[videoId];
  return {
    watched: rec?.watched ?? false,
    position: typeof rec?.position === 'number' && Number.isFinite(rec.position) ? rec.position : 0,
    updatedAt: rec?.updatedAt ?? 0,
  };
}

export function getAllVideoRecords(): Record<string, VideoRecord> {
  return allVideoRecords();
}

export function setVideoPosition(videoId: string, position: number, duration = 0): void {
  const all = allVideoRecords();
  const current = all[videoId] ?? { watched: false, position: 0, updatedAt: 0 };
  const clamped = Math.max(0, Number.isFinite(position) ? position : 0);
  all[videoId] = {
    ...current,
    position: clamped,
    watched: current.watched || (duration > 0 && clamped >= duration - 2),
    updatedAt: Date.now(),
  };
  setJSON('videos', all);
  emit();
}

export function markVideoWatched(videoId: string, position = 0, duration = 0): void {
  const all = allVideoRecords();
  const current = all[videoId] ?? { watched: false, position: 0, updatedAt: 0 };
  all[videoId] = {
    watched: true,
    position: duration > 0 ? Math.max(current.position ?? 0, Math.min(position || duration, duration)) : Math.max(current.position ?? 0, position),
    updatedAt: Date.now(),
  };
  setJSON('videos', all);
  emit();
}

// ---- summary ----

export interface Summary {
  sheetsDone: number;
  bestExam: number | null;
  gamesPlayed: number;
  videosWatched: number;
}

export function getSummary(): Summary {
  const quizzes = allQuizProgress();
  const games = allGames();
  let sheetsDone = 0;
  let bestExam: number | null = null;
  for (const [id, rec] of Object.entries(quizzes)) {
    if (id.startsWith('sheet-') && rec.completed) sheetsDone += 1;
    if (id.startsWith('exam-') && typeof rec.best === 'number') {
      bestExam = bestExam === null ? rec.best : Math.max(bestExam, rec.best);
    }
  }
  let gamesPlayed = 0;
  for (const rec of Object.values(games)) gamesPlayed += rec.plays ?? 0;
  const videos = allVideoRecords();
  let videosWatched = 0;
  for (const rec of Object.values(videos)) if (rec.watched) videosWatched += 1;
  return { sheetsDone, bestExam, gamesPlayed, videosWatched };
}

// ---- reset (§21.4): progress only unless explicitly opted in ----

export interface ResetProgressOptions {
  includeSettings: boolean;
  includeName: boolean;
}

const PROGRESS_KEYS = ['quizzes', 'games', 'gameLevels', 'resume', 'videos', 'lastGameReview'];

export function resetProgress(options: ResetProgressOptions): void {
  for (const name of PROGRESS_KEYS) removeRaw(name);
  if (options.includeName) removeRaw('profile');
  if (options.includeSettings) {
    try {
      if (typeof localStorage !== 'undefined') {
        for (let i = localStorage.length - 1; i >= 0; i -= 1) {
          const key = localStorage.key(i);
          if (key && key.startsWith(PREFIX + SETTINGS_PREFIX)) {
            localStorage.removeItem(key);
          }
        }
      }
    } catch {
      /* storage unavailable */
    }
    removeRaw('narrationEnabled');
    removeRaw('soundMuted');
    removeRaw('speechRateSlow');
    removeRaw('gameFastFeedback');
  }
  emit();
}

/** Full reset (legacy helper): progress + name + settings. */
export function resetAll(): void {
  resetProgress({ includeSettings: true, includeName: true });
  removeRaw('sound');
}
