import { examConfig } from '../config/exam';
import { emitStorageChange, getJSON, resetProgress, setJSON } from '../lib/storage';
import { apiRequest } from './api';
import { getAuthProfile, setAuthProfile } from './profile';
import type { ProgressEntryData } from './types';

const PREFIX = examConfig.storage.prefix;
export const PROGRESS_BUNDLE_KEYS = ['quizzes', 'games', 'gameLevels', 'videos', 'resume'] as const;

type BundleKey = (typeof PROGRESS_BUNDLE_KEYS)[number];

function readRaw(key: BundleKey): string | null {
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
}

function writeRaw(key: BundleKey, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

export function hasLocalProgress(): boolean {
  for (const key of PROGRESS_BUNDLE_KEYS) {
    const raw = readRaw(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (key === 'quizzes') {
        if (Object.keys(parsed).length > 0) return true;
      } else if (key === 'games') {
        if (Object.values(parsed).some((v) => (v as { plays?: number })?.plays && (v as { plays: number }).plays > 0)) return true;
      } else if (key === 'gameLevels') {
        if (Object.keys(parsed).length > 0) return true;
      } else if (key === 'videos') {
        if (Object.values(parsed).some((v) => (v as { watched?: boolean })?.watched)) return true;
      } else if (key === 'resume') {
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) return true;
      }
    } catch {
      /* ignore malformed entries */
    }
  }
  return false;
}

/** Offer the one-time import only after sign-in, only when local progress exists. */
export function shouldOfferImport(): boolean {
  const profile = getAuthProfile();
  return profile !== null && !profile.importedProgress && hasLocalProgress();
}

function collectBundle(): Record<string, ProgressEntryData> {
  const timestamps = getJSON<Record<string, number>>('progressTs', {});
  const snapshot = getJSON<Record<string, string>>('progressSnapshot', {});
  const now = Date.now();
  const entries: Record<string, ProgressEntryData> = {};
  const nextSnapshot: Record<string, string> = {};
  const nextTimestamps: Record<string, number> = { ...timestamps };
  for (const key of PROGRESS_BUNDLE_KEYS) {
    const raw = readRaw(key);
    if (raw === null) continue;
    nextSnapshot[key] = raw;
    if (snapshot[key] !== raw) nextTimestamps[key] = now;
    let value: unknown = null;
    try {
      value = JSON.parse(raw) as unknown;
    } catch {
      value = null;
    }
    entries[key] = { value, updatedAt: nextTimestamps[key] ?? now };
  }
  setJSON('progressSnapshot', nextSnapshot);
  setJSON('progressTs', nextTimestamps);
  return entries;
}

function applyBundle(bundle: Record<string, ProgressEntryData>): void {
  const snapshot: Record<string, string> = {};
  const timestamps: Record<string, number> = {};
  let changed = false;
  for (const key of PROGRESS_BUNDLE_KEYS) {
    const entry = bundle[key];
    if (!entry) continue;
    const serialized = JSON.stringify(entry.value);
    if (readRaw(key) !== serialized) changed = true;
    writeRaw(key, entry.value);
    snapshot[key] = serialized;
    timestamps[key] = entry.updatedAt;
  }
  setJSON('progressSnapshot', snapshot);
  setJSON('progressTs', timestamps);
  // §29.2: pulled progress must show immediately on this device.
  // Guarded by `changed` so the Layout sync loop cannot spin.
  if (changed) emitStorageChange();
}

/**
 * Sync local progress with the account (§23.9): per-key last-write-wins.
 * Returns the keys where the server had a newer value (conflicts).
 * Offline/server-down is silent — local progress keeps working.
 */
export async function syncProgress(): Promise<{ conflicts: string[] }> {
  const profile = getAuthProfile();
  if (!profile) return { conflicts: [] };
  const entries = collectBundle();
  const result = await apiRequest<{ progress: Record<string, ProgressEntryData>; conflicts: string[] }>(
    '/api/profile/progress',
    { method: 'POST', csrf: true, body: { entries } },
  );
  if (result.progress) applyBundle(result.progress);
  if (result.conflicts && result.conflicts.length > 0) {
    setJSON('progressConflictNotice', true);
  }
  return { conflicts: result.conflicts ?? [] };
}

export async function confirmProgressImport(choice: boolean): Promise<void> {
  const profile = getAuthProfile();
  if (!profile) return;
  if (choice) {
    await syncProgress().catch(() => undefined);
  } else {
    // Declined: nothing is imported; local signed-out progress is cleared
    // so it cannot silently merge into the account later.
    resetProgress({ includeSettings: false, includeName: false });
  }
  setAuthProfile({ ...profile, importedProgress: true });
}

export function consumeConflictNotice(): boolean {
  const flag = getJSON<boolean>('progressConflictNotice', false);
  if (flag) setJSON('progressConflictNotice', false);
  return flag;
}
