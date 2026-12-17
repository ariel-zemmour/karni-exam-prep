/**
 * API client for the standalone auth/profile service (§23.9).
 * The base URL is a build-time setting (VITE_API_BASE_URL); in dev the
 * Vite proxy forwards /api to the local service. Session auth rides on
 * httpOnly cookies — passwords never touch storage after submit.
 */
export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  for (const part of document.cookie.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

async function ensureCsrf(): Promise<string | null> {
  const existing = readCookie('csrf');
  if (existing) return existing;
  try {
    const res = await fetch(`${API_BASE}/api/auth/csrf`, { credentials: 'include' });
    const data = (await res.json()) as { csrfToken?: string };
    return data.csrfToken ?? readCookie('csrf');
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  init: { method?: string; body?: unknown; csrf?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (init.csrf) {
    const token = await ensureCsrf();
    if (token) headers['X-CSRF-Token'] = token;
  }
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: init.method ?? 'GET',
      credentials: 'include',
      headers,
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError('server_unavailable');
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new ApiError(typeof data.error === 'string' ? data.error : `http_${res.status}`);
  }
  return data as T;
}
