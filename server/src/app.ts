import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  RateLimiter,
  clearMinistryCookie,
  clearSessionCookies,
  csrfCookie,
  hashPassword,
  hashToken,
  isStrongEnoughPassword,
  isValidEmail,
  ministryStateCookie,
  newSalt,
  parseCookies,
  randomToken,
  sessionCookie,
  verifyPassword,
} from './auth';
import { JsonDb, appendOutbox } from './db';
import type { UserRecord } from './db';
import {
  AssertionError,
  MINISTRY_PUBLIC_LOGIN_URL,
  buildAuthnRequestXml,
  decodeSamlResponse,
  encodeRedirectBinding,
  fetchIdpMetadata,
  getMinistryConfig,
  isMinistryConfigured,
  newRequestId,
  validateAssertion,
} from './ministry';

export interface AppOptions {
  dbPath: string;
  outboxPath: string;
  publicBaseUrl?: string;
  /**
   * When true, new accounts are verified immediately (used on the public
   * deployment until a mail provider is configured via RESEND_API_KEY).
   * Defaults to REQUIRE_EMAIL_VERIFICATION=false in the environment.
   */
  autoVerifyEmail?: boolean;
}

const PROGRESS_KEYS = ['quizzes', 'games', 'gameLevels', 'videos', 'resume'];
const MAX_BODY_BYTES = 4 * 1024 * 1024;
const MAX_PICTURE_CHARS = 2_800_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function isValidProfileName(name: string): boolean {
  return /^[\p{L}\p{M} -]+$/u.test(name.trim()) && name.trim().length >= 2 && name.trim().length <= 20;
}

function publicProfile(user: UserRecord) {
  return {
    id: user.id,
    email: user.provider === 'email' ? user.email : null,
    provider: user.provider,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    profile: user.profile,
  };
}

export function createApp(options: AppOptions): (req: IncomingMessage, res: ServerResponse) => void {
  const db = new JsonDb(options.dbPath);
  const limiter = new RateLimiter();
  const publicBase = options.publicBaseUrl ?? process.env.PUBLIC_BASE_URL ?? 'http://127.0.0.1:5173';

  const sendJson = (res: ServerResponse, status: number, body: unknown) => {
    const payload = JSON.stringify(body);
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(payload);
  };

  const isSecure = (req: IncomingMessage) =>
    req.headers['x-forwarded-proto'] === 'https' ||
    String((req.socket as unknown as { encrypted?: boolean }).encrypted ?? '') === 'true';

  const readRawBody = async (req: IncomingMessage): Promise<string> => {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req) {
      const buf = chunk as Buffer;
      size += buf.length;
      if (size > MAX_BODY_BYTES) throw new Error('body_too_large');
      chunks.push(buf);
    }
    return Buffer.concat(chunks).toString('utf8');
  };

  const readBody = async (req: IncomingMessage): Promise<Record<string, unknown>> => {
    const text = await readRawBody(req);
    if (!text) return {};
    try {
      return JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error('invalid_json');
    }
  };

  /** 302 back to the SPA home; the client reopens the sign-in modal (§28.2). */
  const redirectMinistryResult = (res: ServerResponse, result: 'ok' | 'error') => {
    res.writeHead(302, { Location: `/#/?ministry=${result}` });
    res.end();
  };

  const sessionUser = (req: IncomingMessage): UserRecord | null => {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.session;
    if (!token) return null;
    const session = db.data.sessions[hashToken(token)];
    if (!session) return null;
    if (Date.now() - session.createdAt > SESSION_TTL_MS) return null;
    return db.userById(session.userId);
  };

  const csrfOk = (req: IncomingMessage): boolean => {
    const cookies = parseCookies(req.headers.cookie);
    const header = req.headers['x-csrf-token'];
    return (
      typeof cookies.csrf === 'string' &&
      cookies.csrf.length > 0 &&
      typeof header === 'string' &&
      header === cookies.csrf
    );
  };

  const startSession = (res: ServerResponse, user: UserRecord, req: IncomingMessage) => {
    const token = randomToken();
    db.data.sessions[hashToken(token)] = { userId: user.id, createdAt: Date.now() };
    db.save();
    const secure = isSecure(req);
    res.setHeader('Set-Cookie', [
      sessionCookie(token, secure),
      csrfCookie(randomToken(16), secure),
    ]);
  };

  const requireAuth = (
    req: IncomingMessage,
    res: ServerResponse,
  ): UserRecord | null => {
    const user = sessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: 'unauthorized' });
      return null;
    }
    return user;
  };

  const requireCsrf = (req: IncomingMessage, res: ServerResponse): boolean => {
    if (!csrfOk(req)) {
      sendJson(res, 403, { error: 'csrf' });
      return false;
    }
    return true;
  };

  return async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://localhost');
      const path = url.pathname;
      const method = req.method ?? 'GET';

      // CORS: only echo an explicitly configured origin (owner-set env).
      const allowedOrigin = process.env.ALLOWED_ORIGIN ?? '';
      const origin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
      if (allowedOrigin && origin === allowedOrigin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
        res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      }
      if (method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (path === '/api/health' && method === 'GET') {
        sendJson(res, 200, { ok: true });
        return;
      }

      if (path === '/api/auth/csrf' && method === 'GET') {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies.csrf && cookies.csrf.length > 0 ? cookies.csrf : randomToken(16);
        res.setHeader('Set-Cookie', csrfCookie(token, isSecure(req)));
        sendJson(res, 200, { csrfToken: token });
        return;
      }

      if (path === '/api/auth/ministry/status' && method === 'GET') {
        sendJson(res, 200, { configured: isMinistryConfigured() });
        return;
      }

      // §28: the Ministry button always redirects (same tab) to the
      // official Ministry login. Configured → SAML AuthnRequest with
      // state+nonce cookies; unconfigured → the public login page, with
      // no status text anywhere in the UI.
      if (path === '/api/auth/ministry/start' && method === 'GET') {
        const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '');
        const rateKey = `ministry-start|${ip}`;
        if (limiter.isBlocked(rateKey)) {
          redirectMinistryResult(res, 'error');
          return;
        }
        limiter.recordFailure(rateKey);
        const config = getMinistryConfig();
        if (!config) {
          res.writeHead(302, { Location: MINISTRY_PUBLIC_LOGIN_URL });
          res.end();
          return;
        }
        let ssoUrl = '';
        try {
          ssoUrl = (await fetchIdpMetadata(config)).ssoUrl;
        } catch {
          ssoUrl = '';
        }
        if (!ssoUrl) {
          res.writeHead(302, { Location: MINISTRY_PUBLIC_LOGIN_URL });
          res.end();
          return;
        }
        const requestId = newRequestId();
        const nonce = randomToken(16);
        const xml = buildAuthnRequestXml({
          requestId,
          spEntityId: config.spEntityId,
          acsUrl: config.acsUrl,
          destination: ssoUrl,
          now: new Date(),
        });
        const target = new URL(ssoUrl);
        target.searchParams.set('SAMLRequest', encodeRedirectBinding(xml));
        target.searchParams.set('RelayState', nonce);
        const secure = isSecure(req);
        res.setHeader('Set-Cookie', [
          ministryStateCookie('ministry_state', requestId, secure),
          ministryStateCookie('ministry_nonce', nonce, secure),
        ]);
        res.writeHead(302, { Location: target.toString() });
        res.end();
        return;
      }

      // §28.2: SAML callback. Validates signature/audience/issuer/
      // timestamps/state/nonce; any failure creates no session and
      // returns home with the retry message. The assertion, state and
      // nonce are never logged.
      if (path === '/api/auth/ministry/callback' && method === 'POST') {
        const fail = () => {
          const secure = isSecure(req);
          res.setHeader('Set-Cookie', [
            clearMinistryCookie('ministry_state', secure),
            clearMinistryCookie('ministry_nonce', secure),
          ]);
          redirectMinistryResult(res, 'error');
        };
        const config = getMinistryConfig();
        if (!config) {
          fail();
          return;
        }
        let idp;
        try {
          idp = await fetchIdpMetadata(config);
        } catch {
          fail();
          return;
        }
        const cookies = parseCookies(req.headers.cookie);
        const state = cookies.ministry_state ?? '';
        const nonce = cookies.ministry_nonce ?? '';
        const formText = await readRawBody(req).catch(() => '');
        const form = new URLSearchParams(formText);
        const samlResponse = form.get('SAMLResponse') ?? '';
        const relayState = form.get('RelayState') ?? '';
        if (!state || !nonce || relayState !== nonce || !samlResponse) {
          fail();
          return;
        }
        let subjectHash: string;
        try {
          const claims = validateAssertion(decodeSamlResponse(samlResponse), config, idp, {
            requestId: state,
          });
          subjectHash = hashToken(claims.subjectId);
        } catch (error) {
          void (error instanceof AssertionError ? error.code : 'invalid');
          fail();
          return;
        }
        let user = db.userByMinistrySubject(subjectHash);
        if (!user) {
          user = {
            id: randomToken(16),
            email: '',
            passwordHash: '',
            salt: '',
            emailVerified: true,
            verifyTokenHash: null,
            resetTokenHash: null,
            resetTokenExpiresAt: null,
            provider: 'ministry',
            ministrySubjectHash: subjectHash,
            createdAt: Date.now(),
            profile: {
              name: null,
              avatarId: null,
              pictureDataUrl: null,
              role: null,
              ageGroup: null,
              setupComplete: false,
            },
          };
          db.data.users[user.id] = user;
          (db.data.usersByMinistrySubject ??= {})[subjectHash] = user.id;
          db.save();
        }
        const secure = isSecure(req);
        startSession(res, user, req);
        const existing = res.getHeader('Set-Cookie');
        const list = Array.isArray(existing) ? existing : existing ? [String(existing)] : [];
        res.setHeader('Set-Cookie', [
          ...list,
          clearMinistryCookie('ministry_state', secure),
          clearMinistryCookie('ministry_nonce', secure),
        ]);
        redirectMinistryResult(res, 'ok');
        return;
      }

      if (path === '/api/auth/signup' && method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email ?? '').trim().toLowerCase();
        const password = String(body.password ?? '');
        if (!isValidEmail(email)) {
          sendJson(res, 400, { error: 'email_invalid' });
          return;
        }
        if (!isStrongEnoughPassword(password)) {
          sendJson(res, 400, { error: 'password_too_short' });
          return;
        }
        if (db.userByEmail(email)) {
          sendJson(res, 409, { error: 'email_taken' });
          return;
        }
        const autoVerify =
          options.autoVerifyEmail ??
          process.env.REQUIRE_EMAIL_VERIFICATION === 'false';
        const salt = newSalt();
        const token = randomToken();
        const user: UserRecord = {
          id: randomToken(16),
          email,
          passwordHash: hashPassword(password, salt),
          salt,
          emailVerified: autoVerify,
          verifyTokenHash: autoVerify ? null : hashToken(token),
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          provider: 'email',
          ministrySubjectHash: null,
          createdAt: Date.now(),
          profile: {
            name: null,
            avatarId: null,
            pictureDataUrl: null,
            role: null,
            ageGroup: null,
            setupComplete: false,
          },
        };
        db.data.users[user.id] = user;
        db.data.usersByEmail[email] = user.id;
        db.save();
        if (!autoVerify) {
          appendOutbox(options.outboxPath, {
            to: email,
            kind: 'verify',
            token,
            at: Date.now(),
          });
        }
        void publicBase;
        sendJson(res, 201, { ok: true });
        return;
      }

      if (path === '/api/auth/confirm' && method === 'POST') {
        const body = await readBody(req);
        const token = String(body.token ?? '');
        const hashed = hashToken(token);
        const user = Object.values(db.data.users).find((u) => u.verifyTokenHash === hashed);
        if (!user) {
          sendJson(res, 400, { error: 'token_invalid' });
          return;
        }
        user.emailVerified = true;
        user.verifyTokenHash = null;
        db.save();
        startSession(res, user, req);
        sendJson(res, 200, { ok: true, profile: publicProfile(user) });
        return;
      }

      if (path === '/api/auth/resend' && method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email ?? '').trim().toLowerCase();
        const user = db.userByEmail(email);
        if (user && !user.emailVerified) {
          const token = randomToken();
          user.verifyTokenHash = hashToken(token);
          db.save();
          appendOutbox(options.outboxPath, { to: email, kind: 'verify', token, at: Date.now() });
        }
        sendJson(res, 200, { ok: true });
        return;
      }

      if (path === '/api/auth/signin' && method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email ?? '').trim().toLowerCase();
        const password = String(body.password ?? '');
        const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '');
        const rateKey = `${email}|${ip}`;
        if (limiter.isBlocked(rateKey)) {
          sendJson(res, 429, { error: 'too_many_attempts' });
          return;
        }
        const user = db.userByEmail(email);
        const ok =
          user !== null &&
          user.provider === 'email' &&
          verifyPassword(password, user.salt, user.passwordHash);
        if (!user || !ok) {
          limiter.recordFailure(rateKey);
          sendJson(res, 401, { error: 'wrong_credentials' });
          return;
        }
        if (!user.emailVerified) {
          sendJson(res, 403, { error: 'email_not_verified' });
          return;
        }
        limiter.clear(rateKey);
        startSession(res, user, req);
        sendJson(res, 200, { ok: true, profile: publicProfile(user) });
        return;
      }

      if (path === '/api/auth/forgot' && method === 'POST') {
        const body = await readBody(req);
        const email = String(body.email ?? '').trim().toLowerCase();
        const user = db.userByEmail(email);
        if (user && user.provider === 'email') {
          const token = randomToken();
          user.resetTokenHash = hashToken(token);
          user.resetTokenExpiresAt = Date.now() + 60 * 60 * 1000;
          db.save();
          appendOutbox(options.outboxPath, { to: email, kind: 'reset', token, at: Date.now() });
        }
        sendJson(res, 200, { ok: true });
        return;
      }

      if (path === '/api/auth/reset' && method === 'POST') {
        const body = await readBody(req);
        const token = String(body.token ?? '');
        const password = String(body.password ?? '');
        if (!isStrongEnoughPassword(password)) {
          sendJson(res, 400, { error: 'password_too_short' });
          return;
        }
        const hashed = hashToken(token);
        const user = Object.values(db.data.users).find((u) => u.resetTokenHash === hashed);
        if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < Date.now()) {
          sendJson(res, 400, { error: 'token_invalid' });
          return;
        }
        user.salt = newSalt();
        user.passwordHash = hashPassword(password, user.salt);
        user.resetTokenHash = null;
        user.resetTokenExpiresAt = null;
        db.save();
        sendJson(res, 200, { ok: true });
        return;
      }

      if (path === '/api/auth/me' && method === 'GET') {
        const user = requireAuth(req, res);
        if (!user) return;
        sendJson(res, 200, { profile: publicProfile(user) });
        return;
      }

      if (path === '/api/auth/logout' && method === 'POST') {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const cookies = parseCookies(req.headers.cookie);
        if (cookies.session) delete db.data.sessions[hashToken(cookies.session)];
        db.save();
        res.setHeader('Set-Cookie', clearSessionCookies(isSecure(req)));
        sendJson(res, 200, { ok: true });
        return;
      }

      if (path === '/api/auth/change-password' && method === 'POST') {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const body = await readBody(req);
        const current = String(body.currentPassword ?? '');
        const next = String(body.newPassword ?? '');
        if (user.provider !== 'email' || !verifyPassword(current, user.salt, user.passwordHash)) {
          sendJson(res, 401, { error: 'wrong_credentials' });
          return;
        }
        if (!isStrongEnoughPassword(next)) {
          sendJson(res, 400, { error: 'password_too_short' });
          return;
        }
        user.salt = newSalt();
        user.passwordHash = hashPassword(next, user.salt);
        db.save();
        sendJson(res, 200, { ok: true });
        return;
      }

      if (path === '/api/profile' && method === 'PATCH') {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const body = await readBody(req);
        if (typeof body.name === 'string') {
          if (!isValidProfileName(body.name)) {
            sendJson(res, 400, { error: 'name_invalid' });
            return;
          }
          user.profile.name = body.name.trim();
        }
        if (typeof body.avatarId === 'string' || body.avatarId === null) {
          user.profile.avatarId = body.avatarId;
        }
        if (typeof body.pictureDataUrl === 'string') {
          if (
            !body.pictureDataUrl.startsWith('data:image/') ||
            body.pictureDataUrl.length > MAX_PICTURE_CHARS
          ) {
            sendJson(res, 400, { error: 'picture_too_large' });
            return;
          }
          user.profile.pictureDataUrl = body.pictureDataUrl;
        }
        if (body.pictureDataUrl === null) user.profile.pictureDataUrl = null;
        if (body.role === 'child' || body.role === 'parent') {
          user.profile.role = body.role;
          if (body.role === 'parent') user.profile.ageGroup = null;
        }
        if (typeof body.ageGroup === 'string' || body.ageGroup === null) {
          user.profile.ageGroup = body.ageGroup as string | null;
        }
        if (typeof body.setupComplete === 'boolean') {
          user.profile.setupComplete = body.setupComplete;
        }
        db.save();
        sendJson(res, 200, { profile: publicProfile(user) });
        return;
      }

      if (path === '/api/profile/progress' && method === 'POST') {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const body = await readBody(req);
        const entries = (body.entries ?? {}) as Record<
          string,
          { value: unknown; updatedAt: number }
        >;
        const stored = (db.data.progress[user.id] ??= {});
        const conflicts: string[] = [];
        for (const key of PROGRESS_KEYS) {
          const incoming = entries[key];
          if (!incoming || typeof incoming.updatedAt !== 'number') continue;
          const existing = stored[key];
          if (!existing || incoming.updatedAt >= existing.updatedAt) {
            stored[key] = { value: incoming.value, updatedAt: incoming.updatedAt };
          } else if (JSON.stringify(existing.value) !== JSON.stringify(incoming.value)) {
            conflicts.push(key);
          }
        }
        db.save();
        sendJson(res, 200, { progress: stored, conflicts });
        return;
      }

      if (path === '/api/account' && method === 'DELETE') {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        delete db.data.users[user.id];
        delete db.data.usersByEmail[user.email];
        if (user.ministrySubjectHash) {
          delete db.data.usersByMinistrySubject?.[user.ministrySubjectHash];
        }
        delete db.data.progress[user.id];
        for (const [tokenHash, session] of Object.entries(db.data.sessions)) {
          if (session.userId === user.id) delete db.data.sessions[tokenHash];
        }
        db.save();
        res.setHeader('Set-Cookie', clearSessionCookies(isSecure(req)));
        sendJson(res, 200, { ok: true });
        return;
      }

      sendJson(res, 404, { error: 'not_found' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'server_error';
      if (message === 'body_too_large') {
        sendJson(res, 413, { error: 'body_too_large' });
        return;
      }
      if (message === 'invalid_json') {
        sendJson(res, 400, { error: 'invalid_json' });
        return;
      }
      sendJson(res, 500, { error: 'server_error' });
    }
  };
}
