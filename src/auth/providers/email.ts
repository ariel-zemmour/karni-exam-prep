import { apiRequest } from '../api';
import type { DeviceInfo, ServerProfile } from '../types';

export interface AuthOkResult {
  ok: boolean;
  profile?: ServerProfile;
  /** §29.1: password was correct but a two-step code is required first. */
  needsSecondFactor?: boolean;
}

export function signUpWithEmail(email: string, password: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/signup', {
    method: 'POST',
    body: { email, password },
  });
}

export function confirmEmail(token: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/confirm', {
    method: 'POST',
    body: { token },
  });
}

export function resendVerification(email: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/resend', {
    method: 'POST',
    body: { email },
  });
}

export function signInWithEmail(email: string, password: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/signin', {
    method: 'POST',
    body: { email, password },
  });
}

export function requestPasswordReset(email: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/forgot', {
    method: 'POST',
    body: { email },
  });
}

export function resetPassword(token: string, password: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/reset', {
    method: 'POST',
    body: { token, password },
  });
}

export function changePassword(currentPassword: string, newPassword: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/change-password', {
    method: 'POST',
    csrf: true,
    body: { currentPassword, newPassword },
  });
}

export function fetchMe(): Promise<{ profile: ServerProfile }> {
  return apiRequest('/api/auth/me');
}

/** §29.1: complete sign-in with the emailed two-step code. */
export function verifyTwoFactor(email: string, code: string): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/two-factor/verify', {
    method: 'POST',
    body: { email, code },
  });
}

/** §29.1: turn two-step verification on/off for the signed-in account. */
export function setTwoFactorEnabled(enabled: boolean): Promise<{ ok: boolean; twoFactorEnabled: boolean }> {
  return apiRequest('/api/auth/two-factor/toggle', {
    method: 'POST',
    csrf: true,
    body: { enabled },
  });
}

/** §29.4: signed-in devices list. */
export function fetchDevices(): Promise<{ devices: DeviceInfo[] }> {
  return apiRequest('/api/auth/devices');
}

/** §29.4: sign out of every device. */
export function signOutAllDevices(): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/devices/logout-all', {
    method: 'POST',
    csrf: true,
  });
}

export function signOut(): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/auth/logout', { method: 'POST', csrf: true });
}

export function deleteAccount(): Promise<AuthOkResult> {
  return apiRequest<AuthOkResult>('/api/account', { method: 'DELETE', csrf: true });
}

export function updateServerProfile(patch: {
  name?: string;
  avatarId?: string | null;
  pictureDataUrl?: string | null;
  role?: 'child' | 'parent';
  ageGroup?: string | null;
  setupComplete?: boolean;
  seenTour?: boolean;
}): Promise<{ profile: ServerProfile }> {
  return apiRequest('/api/profile', { method: 'PATCH', csrf: true, body: patch });
}
