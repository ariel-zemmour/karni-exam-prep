import {
  createHash,
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';
import type { DeviceType } from './db';

export function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

export function newSalt(): string {
  return randomBytes(16).toString('hex');
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function isStrongEnoughPassword(password: string): boolean {
  return password.length >= 8;
}

/** Failed sign-in attempts per (email|ip) inside the window. */
export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(
    private readonly maxAttempts = 5,
    private readonly windowMs = 15 * 60 * 1000,
  ) {}

  isBlocked(key: string): boolean {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    this.hits.set(key, recent);
    return recent.length >= this.maxAttempts;
  }

  recordFailure(key: string): void {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    recent.push(now);
    this.hits.set(key, recent);
  }

  clear(key: string): void {
    this.hits.delete(key);
  }
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}

export function sessionCookie(token: string, secure: boolean): string {
  return [
    `session=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=2592000',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export function csrfCookie(token: string, secure: boolean): string {
  return [
    `csrf=${encodeURIComponent(token)}`,
    'Path=/',
    'SameSite=Lax',
    'Max-Age=2592000',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

/** Short-lived (10 min) one-use SAML state/nonce cookie (§28.4). */
export function ministryStateCookie(name: string, value: string, secure: boolean): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    'HttpOnly',
    'Path=/api/auth/ministry',
    'SameSite=Lax',
    'Max-Age=600',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

export function clearMinistryCookie(name: string, secure: boolean): string {
  return [
    `${name}=`,
    'HttpOnly',
    'Path=/api/auth/ministry',
    'SameSite=Lax',
    'Max-Age=0',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

/** Long-lived trusted-device cookie (§29.1): identifies this browser for two-step sign-in. */
export function deviceCookie(deviceId: string, secure: boolean): string {
  return [
    `device=${encodeURIComponent(deviceId)}`,
    'HttpOnly',
    'Path=/',
    'SameSite=Lax',
    'Max-Age=2592000',
    secure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');
}

/** Six-digit two-step verification code (§29.1). */
export function newTwoFactorCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

/** Coarse device class from the User-Agent (§29.4 device list). */
export function classifyDevice(userAgent: string | undefined): DeviceType {
  const ua = userAgent ?? '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'tablet';
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return 'tablet';
  if (/Mobile|iPhone|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return 'mobile';
  }
  return 'desktop';
}

export function clearSessionCookies(secure: boolean): string[] {
  const base = ['Path=/', 'SameSite=Lax', 'Max-Age=0', secure ? 'Secure' : ''].filter(Boolean);
  return [`session=; HttpOnly; ${base.join('; ')}`, `csrf=; ${base.join('; ')}`];
}
