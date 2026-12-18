import {
  emitStorageChange,
  getJSON,
  removeStorageKey,
  resetProgress,
  setJSON,
  setName,
} from '../lib/storage';
import type { AuthProfile, ServerProfile } from './types';
import { updateServerProfile } from './providers/email';

const AUTH_PROFILE_KEY = 'authProfile';

export function getAuthProfile(): AuthProfile | null {
  const parsed = getJSON<AuthProfile | null>(AUTH_PROFILE_KEY, null);
  if (parsed && typeof parsed.twoFactorEnabled !== 'boolean') {
    parsed.twoFactorEnabled = false;
  }
  if (parsed && typeof parsed.seenTour !== 'boolean') {
    parsed.seenTour = false;
  }
  return parsed;
}

/** §39.1 first-visit flag (localStorage karni.v1.visit.seenTour). */
export function hasSeenTourLocal(): boolean {
  try {
    return getJSON<boolean>('visit.seenTour', false) === true;
  } catch {
    return false;
  }
}

export function markTourSeenLocally(): void {
  try {
    setJSON('visit.seenTour', true);
  } catch {
    /* storage unavailable: tour simply shows again next visit */
  }
}

/**
 * §39.4: record the tour as seen locally and, when signed in, on the
 * server with the profile (§29.2 source of truth).
 */
export function markTourSeen(): void {
  markTourSeenLocally();
  const profile = getAuthProfile();
  if (profile) {
    if (!profile.seenTour) setAuthProfile({ ...profile, seenTour: true });
    void updateServerProfile({ seenTour: true }).catch(() => undefined);
  }
}

/** §39.4: reconcile local/server seen flags right after sign-in. */
export function syncSeenTourWithServer(serverSeen: boolean): void {
  if (serverSeen && !hasSeenTourLocal()) {
    markTourSeenLocally();
  } else if (!serverSeen && hasSeenTourLocal()) {
    void updateServerProfile({ seenTour: true }).catch(() => undefined);
  }
}

export function setAuthProfile(profile: AuthProfile | null): void {
  if (profile) {
    setJSON(AUTH_PROFILE_KEY, profile);
    emitStorageChange();
  } else {
    removeStorageKey(AUTH_PROFILE_KEY);
  }
}

/** Map a server profile response into client-side auth state. */
export function authProfileFromServer(server: ServerProfile): AuthProfile {
  const previous = getAuthProfile();
  return {
    id: server.id,
    email: server.provider === 'email' ? server.email : null,
    provider: server.provider,
    name: server.profile.name ?? previous?.name ?? '',
    avatarId: server.profile.avatarId ?? previous?.avatarId ?? null,
    pictureDataUrl: server.profile.pictureDataUrl ?? previous?.pictureDataUrl ?? null,
    role: server.profile.role,
    ageGroup: server.profile.ageGroup,
    setupComplete: server.profile.setupComplete,
    twoFactorEnabled: !!server.twoFactorEnabled,
    seenTour: !!server.profile.seenTour,
    createdAt: server.createdAt,
    importedProgress: previous?.id === server.id ? previous.importedProgress : false,
  };
}

/** Profile name rules (§23.5): 2–20 chars, letters/spaces/hyphens only. */
export function validateProfileName(name: string): boolean {
  const trimmed = name.trim();
  return (
    trimmed.length >= 2 &&
    trimmed.length <= 20 &&
    /^[\p{L}\p{M} -]+$/u.test(trimmed)
  );
}

export function passwordStrength(password: string): 0 | 1 | 2 {
  if (password.length < 8) return 0;
  let score = 0;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (password.length >= 8 && score < 1) return 0;
  return score >= 3 ? 2 : score >= 1 ? 1 : 0;
}

/**
 * Delete local data for this profile only (§23.7): clears the auth
 * profile and local progress, keeps settings (and, by resetProgress
 * defaults, other settings), and clears the sidebar name since the
 * profile name going away with the account.
 */
export function deleteLocalProfileData(): void {
  setAuthProfile(null);
  resetProgress({ includeSettings: false, includeName: true });
}

/** Keep the sidebar/print name in sync with the signed-in profile name. */
export function syncSidebarName(profile: AuthProfile | null): void {
  if (profile?.name) setName(profile.name);
}
