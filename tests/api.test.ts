import { createSign, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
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

  it('ministry provider is unconfigured without env vars: start redirects to the public login', async () => {
    const status = await call(new Jar(), '/api/auth/ministry/status');
    expect(status.json.configured).toBe(false);
    const res = await fetch(`${baseUrl}/api/auth/ministry/start`, { redirect: 'manual' });
    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://lgn.edu.gov.il');
    await res.text();
  });
});

describe('§28 ministry SAML flow (mock identity provider)', () => {
  const SP_ENTITY = 'https://karni.example/sp';
  const ACS_URL = 'https://karni.example/api/auth/ministry/callback';
  const IDP_ENTITY = 'https://idp.example/entity';
  const IDP_SSO = 'https://idp.example/sso';
  const SUBJECT = 'ministry-user-42';

  let idpServer: Server;
  let savedEnv: Record<string, string | undefined>;
  let privateKeyPem: string;
  let wrongPrivateKeyPem: string;
  let flowCounter = 0;

  function buildAssertion(options: {
    inResponseTo: string;
    audience?: string;
    issuer?: string;
    expired?: boolean;
    subject?: string;
    signWith?: string;
  }): string {
    const now = Date.now();
    const notBefore = new Date(now - 60_000).toISOString();
    const notOnOrAfter = new Date(options.expired ? now - 1000 : now + 300_000).toISOString();
    const signedInfo =
      '<ds:SignedInfo><ds:CanonicalizationMethod Algorithm="http://www.w3.org/2001/10/xml-c14n#WithComments"/>' +
      '<ds:SignatureMethod Algorithm="http://www.w3.org/2001/09/xmldsig-more#rsa-sha256"/>' +
      '<ds:Reference URI="#assertion-id"><ds:DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>' +
      '<ds:DigestValue>AAAA</ds:DigestValue></ds:Reference></ds:SignedInfo>';
    const signature = createSign('RSA-SHA256')
      .update(signedInfo)
      .sign(options.signWith ?? privateKeyPem, 'base64');
    return (
      `<saml:Assertion xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion" xmlns:ds="http://www.w3.org/2000/09/xmldsig#" ID="assertion-id" Version="2.0" IssueInstant="${new Date(now).toISOString()}">` +
      `<saml:Issuer>${options.issuer ?? IDP_ENTITY}</saml:Issuer>` +
      `<ds:Signature>${signedInfo}<ds:SignatureValue>${signature}</ds:SignatureValue></ds:Signature>` +
      `<saml:Subject><saml:NameID>${options.subject ?? SUBJECT}</saml:NameID>` +
      `<saml:SubjectConfirmation Method="urn:oasis:names:tc:SAML:2.0:cm:bearer">` +
      `<saml:SubjectConfirmationData NotOnOrAfter="${notOnOrAfter}" InResponseTo="${options.inResponseTo}"/>` +
      `</saml:SubjectConfirmation></saml:Subject>` +
      `<saml:Conditions NotBefore="${notBefore}" NotOnOrAfter="${notOnOrAfter}">` +
      `<saml:AudienceRestriction><saml:Audience>${options.audience ?? SP_ENTITY}</saml:Audience></saml:AudienceRestriction>` +
      `</saml:Conditions></saml:Assertion>`
    );
  }

  async function startFlow(jar: Jar) {
    flowCounter += 1;
    const res = await fetch(`${baseUrl}/api/auth/ministry/start`, {
      redirect: 'manual',
      headers: { 'X-Forwarded-For': `203.0.113.${flowCounter}` },
    });
    const setCookies = res.headers.getSetCookie();
    jar.merge(res);
    const location = res.headers.get('location') ?? '';
    await res.text();
    return { status: res.status, location, setCookies };
  }

  async function callback(
    jar: Jar,
    opts: { xml?: string; relayState?: string; ip?: string },
  ) {
    const params = new URLSearchParams();
    if (opts.xml !== undefined) {
      params.set('SAMLResponse', Buffer.from(opts.xml, 'utf8').toString('base64'));
    }
    if (opts.relayState !== undefined) params.set('RelayState', opts.relayState);
    const headers: Record<string, string> = {
      'Content-Type': 'application/x-www-form-urlencoded',
    };
    if (jar.cookies.size > 0) headers.Cookie = jar.header();
    if (opts.ip) headers['X-Forwarded-For'] = opts.ip;
    const res = await fetch(`${baseUrl}/api/auth/ministry/callback`, {
      method: 'POST',
      redirect: 'manual',
      headers,
      body: params.toString(),
    });
    jar.merge(res);
    const location = res.headers.get('location') ?? '';
    await res.text();
    return { status: res.status, location };
  }

  beforeAll(async () => {
    const main = generateKeyPairSync('rsa', { modulusLength: 2048 });
    privateKeyPem = main.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;
    const publicPem = main.publicKey.export({ type: 'spki', format: 'pem' }) as string;
    const wrong = generateKeyPairSync('rsa', { modulusLength: 2048 });
    wrongPrivateKeyPem = wrong.privateKey.export({ type: 'pkcs8', format: 'pem' }) as string;

    const metadataXml =
      `<EntityDescriptor xmlns="urn:oasis:names:tc:SAML:2.0:metadata" entityID="${IDP_ENTITY}">` +
      `<IDPSSODescriptor protocolSupportEnumeration="urn:oasis:names:tc:SAML:2.0:protocol">` +
      `<SingleSignOnService Binding="urn:oasis:names:tc:SAML:2.0:bindings:HTTP-Redirect" Location="${IDP_SSO}"/>` +
      `</IDPSSODescriptor></EntityDescriptor>`;
    idpServer = createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'application/samlmetadata+xml' });
      res.end(metadataXml);
    });
    await new Promise<void>((resolve) => idpServer.listen(0, '127.0.0.1', resolve));
    const idpAddress = idpServer.address();
    if (!idpAddress || typeof idpAddress === 'string') throw new Error('no idp address');

    const keys = [
      'MINISTRY_SP_ENTITY_ID',
      'MINISTRY_ACS_URL',
      'MINISTRY_IDP_METADATA_URL',
      'MINISTRY_IDP_ENTITY_ID',
      'MINISTRY_IDP_SSO_URL',
      'MINISTRY_IDP_CERT',
    ];
    savedEnv = Object.fromEntries(keys.map((k) => [k, process.env[k]]));
    process.env.MINISTRY_SP_ENTITY_ID = SP_ENTITY;
    process.env.MINISTRY_ACS_URL = ACS_URL;
    process.env.MINISTRY_IDP_METADATA_URL = `http://127.0.0.1:${idpAddress.port}/metadata`;
    process.env.MINISTRY_IDP_CERT = publicPem;
    delete process.env.MINISTRY_IDP_ENTITY_ID;
    delete process.env.MINISTRY_IDP_SSO_URL;
  });

  afterAll(async () => {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await new Promise<void>((resolve) => idpServer.close(() => resolve()));
  });

  it('start redirects to the IdP with a SAMLRequest and sets state/nonce cookies', async () => {
    const jar = new Jar();
    const start = await startFlow(jar);
    expect(start.status).toBe(302);
    expect(start.location.startsWith(`${IDP_SSO}?`)).toBe(true);
    const state = jar.cookies.get('ministry_state') ?? '';
    const nonce = jar.cookies.get('ministry_nonce') ?? '';
    expect(state.length).toBeGreaterThan(10);
    expect(nonce.length).toBeGreaterThan(10);
    const joined = start.setCookies.join('\n');
    expect(joined).toContain('HttpOnly');
    expect(joined).toContain('Max-Age=600');
    const url = new URL(start.location);
    expect(url.searchParams.get('RelayState')).toBe(nonce);
    const requestXml = inflateRawSync(
      Buffer.from(url.searchParams.get('SAMLRequest') ?? '', 'base64'),
    ).toString('utf8');
    expect(requestXml).toContain(`ID="${state}"`);
    expect(requestXml).toContain(`AssertionConsumerServiceURL="${ACS_URL}"`);
    expect(requestXml).toContain(`<saml:Issuer>${SP_ENTITY}</saml:Issuer>`);
  });

  it('successful callback creates a session and routes first-time user to setup (provider ministry, hashed subject only)', async () => {
    const jar = new Jar();
    await startFlow(jar);
    const state = jar.cookies.get('ministry_state') ?? '';
    const nonce = jar.cookies.get('ministry_nonce') ?? '';
    const result = await callback(jar, {
      xml: buildAssertion({ inResponseTo: state }),
      relayState: nonce,
    });
    expect(result.status).toBe(302);
    expect(result.location).toBe('/#/?ministry=ok');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(200);
    const profile = me.json.profile as Record<string, unknown>;
    expect(profile.provider).toBe('ministry');
    expect(profile.email).toBeNull();
    const inner = profile.profile as Record<string, unknown>;
    expect(inner.setupComplete).toBe(false);
    const dbRaw = readFileSync(join(dir, 'db.json'), 'utf8');
    expect(dbRaw).not.toContain(SUBJECT);
  });

  it('rejects a wrong signature and creates no session', async () => {
    const jar = new Jar();
    await startFlow(jar);
    const state = jar.cookies.get('ministry_state') ?? '';
    const nonce = jar.cookies.get('ministry_nonce') ?? '';
    const result = await callback(jar, {
      xml: buildAssertion({ inResponseTo: state, signWith: wrongPrivateKeyPem }),
      relayState: nonce,
    });
    expect(result.location).toBe('/#/?ministry=error');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('rejects a wrong audience and creates no session', async () => {
    const jar = new Jar();
    await startFlow(jar);
    const state = jar.cookies.get('ministry_state') ?? '';
    const nonce = jar.cookies.get('ministry_nonce') ?? '';
    const result = await callback(jar, {
      xml: buildAssertion({ inResponseTo: state, audience: 'https://other.example/sp' }),
      relayState: nonce,
    });
    expect(result.location).toBe('/#/?ministry=error');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('rejects an expired assertion and creates no session', async () => {
    const jar = new Jar();
    await startFlow(jar);
    const state = jar.cookies.get('ministry_state') ?? '';
    const nonce = jar.cookies.get('ministry_nonce') ?? '';
    const result = await callback(jar, {
      xml: buildAssertion({ inResponseTo: state, expired: true }),
      relayState: nonce,
    });
    expect(result.location).toBe('/#/?ministry=error');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('rejects a mismatched state and creates no session', async () => {
    const jar = new Jar();
    await startFlow(jar);
    jar.cookies.set('ministry_state', '_tamperedstate0000000000000000');
    const nonce = jar.cookies.get('ministry_nonce') ?? '';
    const result = await callback(jar, {
      xml: buildAssertion({ inResponseTo: '_originalstate000000000000000' }),
      relayState: nonce,
    });
    expect(result.location).toBe('/#/?ministry=error');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('rejects a mismatched nonce (RelayState) and creates no session', async () => {
    const jar = new Jar();
    await startFlow(jar);
    const state = jar.cookies.get('ministry_state') ?? '';
    const result = await callback(jar, {
      xml: buildAssertion({ inResponseTo: state }),
      relayState: 'bogus-nonce',
    });
    expect(result.location).toBe('/#/?ministry=error');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('cancelled sign-in (no SAMLResponse) returns to the modal error result', async () => {
    const jar = new Jar();
    await startFlow(jar);
    const result = await callback(jar, {});
    expect(result.location).toBe('/#/?ministry=error');
    const me = await call(jar, '/api/auth/me');
    expect(me.status).toBe(401);
  });
});

describe('§29 two-step sign-in, devices and cross-device progress', () => {
  const password = 'correct horse battery';

  async function makeAccount(email: string): Promise<Jar> {
    const jar = new Jar();
    await call(jar, '/api/auth/csrf');
    const signup = await call(jar, '/api/auth/signup', {
      method: 'POST',
      body: { email, password },
    });
    expect(signup.status).toBe(201);
    const entry = [...readOutbox(outboxPath)]
      .reverse()
      .find((e) => e.to === email && e.kind === 'verify');
    expect(entry).toBeTruthy();
    const confirmed = await call(jar, '/api/auth/confirm', {
      method: 'POST',
      body: { token: entry?.token },
    });
    expect(confirmed.status).toBe(200);
    return jar;
  }

  async function signOut(jar: Jar) {
    const res = await call(jar, '/api/auth/logout', { method: 'POST', csrf: true });
    expect(res.status).toBe(200);
  }

  async function signInFresh(email: string, ip: string) {
    const jar = new Jar();
    const res = await call(jar, '/api/auth/signin', {
      method: 'POST',
      headers: { 'X-Forwarded-For': ip },
      body: { email, password },
    });
    return { jar, res };
  }

  it('correct password on a new device creates a session without a code (two-step off by default)', async () => {
    const email = 'dev-a@example.com';
    const jarA = await makeAccount(email);
    const created = (await call(jarA, '/api/auth/me')).json.profile as Record<string, unknown>;
    expect(created.twoFactorEnabled).toBe(false);
    await signOut(jarA);

    const { jar: jarB, res } = await signInFresh(email, '198.51.100.1');
    expect(res.status).toBe(200);
    expect(res.json.needsSecondFactor).toBeUndefined();
    const me = await call(jarB, '/api/auth/me');
    expect(me.status).toBe(200);
  });

  it('asks for a code when two-step is on; wrong code rejected; correct code signs in and trusts the device', async () => {
    const email = 'dev-b@example.com';
    const jarA = await makeAccount(email);
    const toggle = await call(jarA, '/api/auth/two-factor/toggle', {
      method: 'POST',
      csrf: true,
      body: { enabled: true },
    });
    expect(toggle.status).toBe(200);
    expect(toggle.json.twoFactorEnabled).toBe(true);
    await signOut(jarA);

    const { jar: jarB, res } = await signInFresh(email, '198.51.100.2');
    expect(res.status).toBe(200);
    expect(res.json.needsSecondFactor).toBe(true);
    expect((await call(jarB, '/api/auth/me')).status).toBe(401);

    const codeEntry = [...readOutbox(outboxPath)]
      .reverse()
      .find((e) => e.to === email && e.kind === 'twofactor');
    expect(codeEntry).toBeTruthy();
    const correctCode = codeEntry?.token ?? '';
    const wrongCode = correctCode === '000000' ? '111111' : '000000';
    const wrong = await call(jarB, '/api/auth/two-factor/verify', {
      method: 'POST',
      headers: { 'X-Forwarded-For': '198.51.100.2' },
      body: { email, code: wrongCode },
    });
    expect(wrong.status).toBe(401);

    const verified = await call(jarB, '/api/auth/two-factor/verify', {
      method: 'POST',
      headers: { 'X-Forwarded-For': '198.51.100.2' },
      body: { email, code: correctCode },
    });
    expect(verified.status).toBe(200);
    expect((await call(jarB, '/api/auth/me')).status).toBe(200);

    // Same browser (same device cookie): no code next time.
    const deviceCookie = jarB.cookies.get('device');
    expect(deviceCookie).toBeTruthy();
    const jarB2 = new Jar();
    jarB2.cookies.set('device', deviceCookie ?? '');
    const again = await call(jarB2, '/api/auth/signin', {
      method: 'POST',
      headers: { 'X-Forwarded-For': '198.51.100.3' },
      body: { email, password },
    });
    expect(again.status).toBe(200);
    expect(again.json.needsSecondFactor).toBeUndefined();
    expect((await call(jarB2, '/api/auth/me')).status).toBe(200);
  });

  it('progress written on device A appears on device B after sign-in, with no loss', async () => {
    const email = 'dev-c@example.com';
    const jarA = await makeAccount(email);
    await call(jarA, '/api/auth/csrf');
    const written = await call(jarA, '/api/profile/progress', {
      method: 'POST',
      csrf: true,
      body: {
        entries: {
          quizzes: {
            value: { 'sheet-combined-1': { checked: true, completed: true, best: 87 } },
            updatedAt: 1000,
          },
          gameLevels: { value: { 'series-1': { stars: 3 } }, updatedAt: 1000 },
          videos: { value: { 'video-1': { watched: true } }, updatedAt: 1000 },
        },
      },
    });
    expect(written.status).toBe(200);
    await signOut(jarA);

    const { jar: jarB } = await signInFresh(email, '198.51.100.4');
    await call(jarB, '/api/auth/csrf');
    const pulled = await call(jarB, '/api/profile/progress', {
      method: 'POST',
      csrf: true,
      body: { entries: {} },
    });
    expect(pulled.status).toBe(200);
    const progress = pulled.json.progress as Record<
      string,
      { value: Record<string, unknown> }
    >;
    expect(progress.quizzes?.value).toEqual({
      'sheet-combined-1': { checked: true, completed: true, best: 87 },
    });
    expect(progress.gameLevels?.value).toEqual({ 'series-1': { stars: 3 } });
    expect(progress.videos?.value).toEqual({ 'video-1': { watched: true } });
  });

  it('changing the password signs out other devices but keeps this one', async () => {
    const email = 'dev-d@example.com';
    const jarA = await makeAccount(email);
    const { jar: jarB } = await signInFresh(email, '198.51.100.5');
    expect((await call(jarB, '/api/auth/me')).status).toBe(200);

    await call(jarA, '/api/auth/csrf');
    const changed = await call(jarA, '/api/auth/change-password', {
      method: 'POST',
      csrf: true,
      body: { currentPassword: password, newPassword: 'brand new password 9' },
    });
    expect(changed.status).toBe(200);
    expect((await call(jarB, '/api/auth/me')).status).toBe(401);
    expect((await call(jarA, '/api/auth/me')).status).toBe(200);
  });

  it('device list works and logout-all signs out everywhere', async () => {
    const email = 'dev-e@example.com';
    const jarA = await makeAccount(email);
    const { jar: jarB } = await signInFresh(email, '198.51.100.6');

    const list = await call(jarA, '/api/auth/devices');
    expect(list.status).toBe(200);
    const devices = list.json.devices as { type: string; current: boolean }[];
    expect(devices.length).toBeGreaterThanOrEqual(2);
    expect(devices.some((d) => d.current)).toBe(true);
    expect(devices.every((d) => typeof d.type === 'string')).toBe(true);

    await call(jarA, '/api/auth/csrf');
    const out = await call(jarA, '/api/auth/devices/logout-all', {
      method: 'POST',
      csrf: true,
    });
    expect(out.status).toBe(200);
    expect((await call(jarA, '/api/auth/me')).status).toBe(401);
    expect((await call(jarB, '/api/auth/me')).status).toBe(401);
  });

  it('repeated sign-in failures are rate-limited and alert the parent by email (outbox)', async () => {
    const email = 'dev-f@example.com';
    const jarA = await makeAccount(email);
    await signOut(jarA);

    for (let i = 0; i < 5; i += 1) {
      const attempt = await call(new Jar(), '/api/auth/signin', {
        method: 'POST',
        headers: { 'X-Forwarded-For': '198.51.100.7' },
        body: { email, password: 'wrong password here' },
      });
      expect(attempt.status).toBe(401);
    }
    const blocked = await call(new Jar(), '/api/auth/signin', {
      method: 'POST',
      headers: { 'X-Forwarded-For': '198.51.100.7' },
      body: { email, password },
    });
    expect(blocked.status).toBe(429);
    const alert = [...readOutbox(outboxPath)]
      .reverse()
      .find((e) => e.to === email && e.kind === 'alert');
    expect(alert).toBeTruthy();
  });
});
