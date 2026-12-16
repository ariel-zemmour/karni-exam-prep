import { apiRequest } from '../api';
import type { ServerProfile } from '../types';

export interface AuthOkResult {
  ok: boolean;
  profile?: ServerProfile;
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
}): Promise<{ profile: ServerProfile }> {
  return apiRequest('/api/profile', { method: 'PATCH', csrf: true, body: patch });
}
