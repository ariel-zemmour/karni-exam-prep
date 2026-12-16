import { apiRequest, ApiError } from '../api';

/**
 * Ministry of Education sign-in adapter (§23.4).
 *
 * Configuration is read ONLY from build-time environment variables the
 * owner fills in after agreeing with the Ministry (or the identity
 * provider the Ministry uses). No endpoints or client IDs are invented
 * or hard-coded here. Until the variables exist, the option is shown
 * disabled with a Hebrew notice in the UI.
 */
function envValue(name: string): string {
  try {
    const value = (import.meta.env as Record<string, string | undefined>)[name];
    return typeof value === 'string' ? value : '';
  } catch {
    return '';
  }
}

let devWarningShown = false;

/** Developer-only heads-up, logged once in dev builds and never shown in the UI. */
export function warnMinistryNotConfiguredInDev(): void {
  if (devWarningShown) return;
  devWarningShown = true;
  try {
    if (import.meta.env.DEV && !isMinistryConfigured()) {
      console.warn('[ministry] Ministry sign-in is not configured (VITE_MINISTRY_* env vars missing).');
    }
  } catch {
    /* env access unavailable */
  }
}

warnMinistryNotConfiguredInDev();

export function isMinistryConfigured(): boolean {
  return Boolean(
    envValue('VITE_MINISTRY_CLIENT_ID') &&
      envValue('VITE_MINISTRY_REDIRECT_URL') &&
      envValue('VITE_MINISTRY_AUTHORIZE_URL'),
  );
}

/** Ask the server for the provider authorize URL (built from env config). */
export async function startMinistrySignIn(): Promise<string> {
  if (!isMinistryConfigured()) {
    throw new ApiError('ministry_not_configured');
  }
  const result = await apiRequest<{ authorizeUrl: string }>('/api/auth/ministry/start', {
    method: 'POST',
  });
  return result.authorizeUrl;
}
