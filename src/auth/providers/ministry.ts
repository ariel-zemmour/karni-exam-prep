import { API_BASE } from '../api';

/**
 * Ministry of Education sign-in (§28). The button is always visible; it
 * navigates (same tab, never an iframe) to the server's start endpoint,
 * which redirects to the official Ministry login — a SAML request when
 * the Ministry values are configured on the server, otherwise the
 * public Ministry login page. Credentials are entered only on the
 * Ministry's own page; this site never shows its form.
 */
export function startMinistryRedirect(): string {
  return `${API_BASE}/api/auth/ministry/start`;
}

let devWarningShown = false;

/** Developer-only heads-up, logged once in dev builds and never shown in the UI. */
export function warnMinistryNotConfiguredInDev(): void {
  if (devWarningShown) return;
  devWarningShown = true;
  try {
    if (import.meta.env.DEV) {
      void fetch(`${API_BASE}/api/auth/ministry/status`, { credentials: 'include' })
        .then(async (res) => {
          const data = (await res.json().catch(() => ({}))) as { configured?: boolean };
          if (res.ok && data.configured === false) {
            console.warn(
              '[ministry] Ministry sign-in values are not set on the server; the button redirects to the public Ministry login page.',
            );
          }
        })
        .catch(() => undefined);
    }
  } catch {
    /* env access unavailable */
  }
}

warnMinistryNotConfiguredInDev();
