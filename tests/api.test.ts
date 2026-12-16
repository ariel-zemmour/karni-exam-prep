import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/src/app';
import { readOutbox } from '../server/src/db';

let server: Server;
let baseUrl: string;
let dir: string;
let outboxPath: string;

class Jar {
  cookies = new Map<string, string>();

  merge(res: Response) {
    for (const cookie of res.headers.getSetCookie()) {
      const [pair] = cookie.split(';');
      const eq = pair.indexOf('=');
      if (eq > 0) this.cookies.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
    }
  }

  header(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
  }
}

async function call(
  jar: Jar,
  path: string,
  init: { method?: string; body?: unknown; csrf?: boolean; headers?: Record<string, string> } = {},
): Promise<{ status: number; json: Record<string, unknown> }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(init.headers ?? {}) };
  if (jar.cookies.size > 0) headers.Cookie = jar.header();
  if (init.csrf) {
    const token = jar.cookies.get('csrf');
    if (token) headers['X-CSRF-Token'] = token;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: init.method ?? 'GET',
    headers,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  jar.merge(res);
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { status: res.status, json };
}

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'karni-api-'));
  outboxPath = join(dir, 'outbox.json');
  const app = createApp({ dbPath: join(dir, 'db.json'), outboxPath, publicBaseUrl: 'http://127.0.0.1:5173' });
  server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('no address');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('§23 auth API', () => {
  const email = 'parent-api@example.com';
  const password = 'correct horse battery';

  it('requires verified email before sign-in, then signs in and loads the profile', async () => {
    const jar = new Jar();
    const signup = await call(jar, '/api/auth/signup', {
      method: 'POST',
      body: { email, password },
    });
    expect(signup.status).toBe(201);

    const blocked = await call(jar, '/api/auth/signin', {
      method: 'POST',
      body: { email, password },
    });
    expect(blocked.status).toBe(403);
    expect(blocked.json.error).toBe('email_not_verified');

    const outbox = readOutbox(outboxPath);
    const verify = outbox.find((e) => e.to === email && e.kind === 'verify');
    expect(verify).toBeTruthy();

    const confirmed = await call(jar, '/api/auth/confirm', {
      method: 'POST',
      body: { token: verify?.token },
    });
    expect(confirmed.status).toBe(200);

    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(200);
    const profile = me.json.profile as { email: string; profile: { setupComplete: boolean } };
    expect(profile.email).toBe(email);
    expect(profile.profile.setupComplete).toBe(false);
  });

  it('updates the profile and syncs progress with CSRF protection', async () => {
    const jar = new Jar();
    await call(jar, '/api/auth/csrf');
    const signin = await call(jar, '/api/auth/signin', {
      method: 'POST',
      body: { email, password },
    });
    expect(signin.status).toBe(200);

    const patched = await call(jar, '/api/profile', {
      method: 'PATCH',
      csrf: true,
      body: { name: 'דנה', avatarId: 'bear-05', role: 'child', ageGroup: '7-8', setupComplete: true },
    });
    expect(patched.status).toBe(200);

    const noCsrf = await call(jar, '/api/profile/progress', {
      method: 'POST',
      body: { entries: { quizzes: { value: { a: 1 }, updatedAt: 100 } } },
    });
    expect(noCsrf.status).toBe(403);

    const synced = await call(jar, '/api/profile/progress', {
      method: 'POST',
      csrf: true,
      body: { entries: { quizzes: { value: { 'sheet-combined-1': { best: 80 } }, updatedAt: 100 } } },
    });
    expect(synced.status).toBe(200);
    const progress = synced.json.progress as Record<string, { updatedAt: number }>;
    expect(progress.quizzes.updatedAt).toBe(100);
  });

  it('password reset works and rate limiting blocks repeated failures', async () => {
    const jar = new Jar();
    const forgot = await call(jar, '/api/auth/forgot', {
      method: 'POST',
      body: { email },
    });
    expect(forgot.status).toBe(200);
    const resetEntry = readOutbox(outboxPath).filter((e) => e.kind === 'reset').at(-1);
    expect(resetEntry).toBeTruthy();
    const reset = await call(jar, '/api/auth/reset', {
      method: 'POST',
      body: { token: resetEntry?.token, password: 'brand new password 9' },
    });
    expect(reset.status).toBe(200);

    const signin = await call(new Jar(), '/api/auth/signin', {
      method: 'POST',
      body: { email, password: 'brand new password 9' },
    });
    expect(signin.status).toBe(200);

    const attacker = new Jar();
    let lastStatus = 0;
    for (let i = 0; i < 7; i += 1) {
      const attempt = await call(attacker, '/api/auth/signin', {
        method: 'POST',
        body: { email, password: 'wrong-password' },
      });
      lastStatus = attempt.status;
    }
    expect(lastStatus).toBe(429);
  });

  it('account deletion removes server data', async () => {
    const jar = new Jar();
    await call(jar, '/api/auth/csrf');
    const signin = await call(jar, '/api/auth/signin', {
      method: 'POST',
      headers: { 'X-Forwarded-For': '203.0.113.9' },
      body: { email, password: 'brand new password 9' },
    });
    expect(signin.status).toBe(200);
    const deleted = await call(jar, '/api/account', { method: 'DELETE', csrf: true });
    expect(deleted.status).toBe(200);
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
    const dbRaw = readFileSync(join(dir, 'db.json'), 'utf8');
    expect(dbRaw).not.toContain(email);
  });

  it('ministry provider is unconfigured without env vars', async () => {
    const status = await call(new Jar(), '/api/auth/ministry/status');
    expect(status.json.configured).toBe(false);
    const start = await call(new Jar(), '/api/auth/ministry/start', { method: 'POST', body: {} });
    expect(start.status).toBe(501);
  });
});
