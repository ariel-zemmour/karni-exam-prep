// api/_handler.ts
import { existsSync as existsSync2, readFileSync as readFileSync2, writeFileSync as writeFileSync2 } from "node:fs";
import { get, put } from "@vercel/blob";

// server/src/auth.ts
import {
  createHash,
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual
} from "node:crypto";
function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString("hex");
}
function newSalt() {
  return randomBytes(16).toString("hex");
}
function verifyPassword(password, salt, expectedHash) {
  const actual = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
function randomToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}
function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}
function isStrongEnoughPassword(password) {
  return password.length >= 8;
}
var RateLimiter = class {
  constructor(maxAttempts = 5, windowMs = 15 * 60 * 1e3) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }
  maxAttempts;
  windowMs;
  hits = /* @__PURE__ */ new Map();
  isBlocked(key) {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    this.hits.set(key, recent);
    return recent.length >= this.maxAttempts;
  }
  recordFailure(key) {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    recent.push(now);
    this.hits.set(key, recent);
  }
  clear(key) {
    this.hits.delete(key);
  }
};
function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    out[part.slice(0, eq).trim()] = decodeURIComponent(part.slice(eq + 1).trim());
  }
  return out;
}
function sessionCookie(token, secure) {
  return [
    `session=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    "Max-Age=2592000",
    secure ? "Secure" : ""
  ].filter(Boolean).join("; ");
}
function csrfCookie(token, secure) {
  return [
    `csrf=${encodeURIComponent(token)}`,
    "Path=/",
    "SameSite=Lax",
    "Max-Age=2592000",
    secure ? "Secure" : ""
  ].filter(Boolean).join("; ");
}
function ministryStateCookie(name, value, secure) {
  return [
    `${name}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "Path=/api/auth/ministry",
    "SameSite=Lax",
    "Max-Age=600",
    secure ? "Secure" : ""
  ].filter(Boolean).join("; ");
}
function clearMinistryCookie(name, secure) {
  return [
    `${name}=`,
    "HttpOnly",
    "Path=/api/auth/ministry",
    "SameSite=Lax",
    "Max-Age=0",
    secure ? "Secure" : ""
  ].filter(Boolean).join("; ");
}
function deviceCookie(deviceId, secure) {
  return [
    `device=${encodeURIComponent(deviceId)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    "Max-Age=2592000",
    secure ? "Secure" : ""
  ].filter(Boolean).join("; ");
}
function newTwoFactorCode() {
  return String(randomInt(0, 1e6)).padStart(6, "0");
}
function classifyDevice(userAgent) {
  const ua = userAgent ?? "";
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return "tablet";
  if (/Android/i.test(ua) && !/Mobile/i.test(ua)) return "tablet";
  if (/Mobile|iPhone|iPod|Android|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return "mobile";
  }
  return "desktop";
}
function clearSessionCookies(secure) {
  const base = ["Path=/", "SameSite=Lax", "Max-Age=0", secure ? "Secure" : ""].filter(Boolean);
  return [`session=; HttpOnly; ${base.join("; ")}`, `csrf=; ${base.join("; ")}`];
}

// server/src/db.ts
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
var EMPTY = {
  users: {},
  usersByEmail: {},
  usersByMinistrySubject: {},
  sessions: {},
  progress: {}
};
var JsonDb = class {
  data;
  filePath;
  constructor(filePath) {
    this.filePath = filePath;
    if (existsSync(filePath)) {
      try {
        const parsed = JSON.parse(readFileSync(filePath, "utf8"));
        this.data = { ...EMPTY, ...parsed };
      } catch {
        this.data = structuredClone(EMPTY);
      }
    } else {
      this.data = structuredClone(EMPTY);
    }
  }
  save() {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data, null, 2), "utf8");
    renameSync(tmp, this.filePath);
  }
  userByEmail(email) {
    const id = this.data.usersByEmail[email.toLowerCase()];
    return id ? this.data.users[id] ?? null : null;
  }
  userById(id) {
    return this.data.users[id] ?? null;
  }
  userByMinistrySubject(subjectHash) {
    const id = this.data.usersByMinistrySubject?.[subjectHash];
    if (id) return this.data.users[id] ?? null;
    return Object.values(this.data.users).find((u) => u.ministrySubjectHash === subjectHash) ?? null;
  }
};
function mergeDbData(target, source) {
  for (const [id, user] of Object.entries(source.users ?? {})) {
    if (!target.users[id]) target.users[id] = user;
  }
  Object.assign(target.usersByEmail, source.usersByEmail ?? {});
  Object.assign(target.usersByMinistrySubject, source.usersByMinistrySubject ?? {});
  for (const [tokenHash, session] of Object.entries(source.sessions ?? {})) {
    if (!target.sessions[tokenHash]) target.sessions[tokenHash] = session;
  }
  for (const [userId, entries] of Object.entries(source.progress ?? {})) {
    const mine = target.progress[userId] ??= {};
    for (const [key, entry] of Object.entries(entries)) {
      const existing = mine[key];
      if (!existing || entry.updatedAt > existing.updatedAt) mine[key] = entry;
    }
  }
}
function appendOutbox(outboxPath, entry) {
  mkdirSync(dirname(outboxPath), { recursive: true });
  let items = [];
  if (existsSync(outboxPath)) {
    try {
      const parsed = JSON.parse(readFileSync(outboxPath, "utf8"));
      if (Array.isArray(parsed)) items = parsed;
    } catch {
      items = [];
    }
  }
  items.push(entry);
  writeFileSync(outboxPath, JSON.stringify(items, null, 2), "utf8");
}

// server/src/ministry.ts
import { createPublicKey, createVerify, randomBytes as randomBytes2, X509Certificate } from "node:crypto";
import { deflateRawSync } from "node:zlib";

// src/config/ministry.ts
var MINISTRY_PUBLIC_LOGIN_URL = "https://lgn.edu.gov.il";

// server/src/ministry.ts
function getMinistryConfig() {
  const spEntityId = process.env.MINISTRY_SP_ENTITY_ID ?? "";
  const acsUrl = process.env.MINISTRY_ACS_URL ?? "";
  const idpMetadataUrl = process.env.MINISTRY_IDP_METADATA_URL ?? "";
  if (!spEntityId || !acsUrl || !idpMetadataUrl) return null;
  return {
    spEntityId,
    acsUrl,
    idpMetadataUrl,
    idpEntityId: process.env.MINISTRY_IDP_ENTITY_ID || void 0,
    idpSsoUrl: process.env.MINISTRY_IDP_SSO_URL || void 0,
    idpCertPem: process.env.MINISTRY_IDP_CERT || void 0
  };
}
function isMinistryConfigured() {
  return getMinistryConfig() !== null;
}
var metadataCache = null;
function pemFromBase64(b64) {
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN CERTIFICATE-----
${lines.join("\n")}
-----END CERTIFICATE-----`;
}
async function fetchIdpMetadata(config2) {
  if (metadataCache && Date.now() - metadataCache.at < 10 * 60 * 1e3) {
    return metadataCache.value;
  }
  const res = await fetch(config2.idpMetadataUrl, {
    signal: AbortSignal.timeout(5e3)
  });
  if (!res.ok) throw new Error("metadata_fetch_failed");
  const xml = await res.text();
  const entityId = config2.idpEntityId ?? xml.match(/entityID="([^"]+)"/)?.[1] ?? "";
  const ssoMatch = xml.match(
    /SingleSignOnService[^>]*Binding="[^"]*HTTP-Redirect"[^>]*Location="([^"]+)"/i
  ) ?? xml.match(/SingleSignOnService[^>]*Location="([^"]+)"/i) ?? xml.match(/Location="([^"]+)"/i);
  const ssoUrl = config2.idpSsoUrl ?? ssoMatch?.[1] ?? "";
  const certB64 = xml.match(/<[^>]*X509Certificate[^>]*>([^<]+)</i)?.[1]?.replace(/\s+/g, "");
  const value = {
    entityId,
    ssoUrl,
    certificatePem: config2.idpCertPem ?? (certB64 ? pemFromBase64(certB64) : null)
  };
  metadataCache = { at: Date.now(), value };
  return value;
}
function buildAuthnRequestXml(params) {
  const instant = params.now.toISOString();
  return `<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion" ID="${params.requestId}" Version="2.0" IssueInstant="${instant}" Destination="${params.destination}" AssertionConsumerServiceURL="${params.acsUrl}"><saml:Issuer>${params.spEntityId}</saml:Issuer><samlp:NameIDPolicy Format="urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified" AllowCreate="true"/></samlp:AuthnRequest>`;
}
function encodeRedirectBinding(xml) {
  return deflateRawSync(Buffer.from(xml, "utf8")).toString("base64");
}
var AssertionError = class extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
  code;
};
function parseClaims(xml) {
  const issuer = xml.match(/<[^>]*Issuer[^>]*>([^<]+)</i)?.[1]?.trim() ?? "";
  const audience = xml.match(/<[^>]*Audience[^>]*>([^<]+)</i)?.[1]?.trim() ?? "";
  const nameId = xml.match(/<[^>]*NameID[^>]*>([^<]+)</i)?.[1]?.trim() ?? "";
  const conditions = xml.match(/<[^>]*Conditions[^>]*NotBefore="([^"]+)"[^>]*NotOnOrAfter="([^"]+)"/i);
  const confirmation = xml.match(
    /<[^>]*SubjectConfirmationData[^>]*NotOnOrAfter="([^"]+)"[^>]*InResponseTo="([^"]+)"/i
  );
  const confirmationAlt = xml.match(
    /<[^>]*SubjectConfirmationData[^>]*InResponseTo="([^"]+)"[^>]*NotOnOrAfter="([^"]+)"/i
  );
  const notOnOrAfterText = confirmation?.[1] ?? confirmationAlt?.[2] ?? conditions?.[2] ?? "";
  return {
    subjectId: nameId,
    issuer,
    audience,
    notBefore: conditions ? Date.parse(conditions[1]) : Number.NaN,
    notOnOrAfter: Date.parse(notOnOrAfterText),
    inResponseTo: confirmation?.[2] ?? confirmationAlt?.[1] ?? null
  };
}
function toPublicKey(certPem) {
  try {
    return new X509Certificate(certPem).publicKey;
  } catch {
    return createPublicKey(certPem);
  }
}
function signedInfoCandidates(xml) {
  const match = xml.match(/<[^>]*SignedInfo[\s\S]*?<\/[^>]*SignedInfo>/i);
  if (!match) return [];
  const raw = match[0];
  const sortAttrs = (text) => text.replace(/<([^>\s]+)((?:\s+[^>]*?)?)(\/?)>/g, (_m, tag, attrs, slash) => {
    const own = attrs.trim();
    if (!own) return `<${tag}${slash}>`;
    const parts = own.match(/[^\s=]+\s*=\s*"[^"]*"|[^\s=]+\s*=\s*'[^']*'/g) ?? [];
    parts.sort();
    return `<${tag} ${parts.join(" ")}${slash}>`;
  });
  const sorted = sortAttrs(raw);
  const candidates = /* @__PURE__ */ new Set([raw, sorted]);
  const ancestorDecls = [...xml.matchAll(/\sxmlns(?::[A-Za-z0-9_-]+)?="[^"]+"/g)].map((m) => m[0]);
  if (ancestorDecls.length > 0) {
    const withDecls = sorted.replace(/<([^>\s]+)/, (_m, tag) => `<${tag}${ancestorDecls.join("")}`);
    candidates.add(withDecls);
  }
  return [...candidates];
}
function verifySignature(xml, certificatePem) {
  const signatureB64 = xml.match(/<[^>]*SignatureValue[^>]*>([^<]+)</i)?.[1]?.replace(/\s+/g, "") ?? "";
  if (!signatureB64) return false;
  let publicKey;
  try {
    publicKey = toPublicKey(certificatePem);
  } catch {
    return false;
  }
  const signature = Buffer.from(signatureB64, "base64");
  for (const candidate of signedInfoCandidates(xml)) {
    try {
      const verifier = createVerify("RSA-SHA256");
      verifier.update(candidate, "utf8");
      if (verifier.verify(publicKey, signature)) return true;
    } catch {
    }
  }
  return false;
}
function validateAssertion(xml, config2, idp, expected) {
  const claims = parseClaims(xml);
  const now = expected.now ?? Date.now();
  if (!claims.subjectId) throw new AssertionError("missing_subject");
  if (idp.entityId && claims.issuer !== idp.entityId) {
    throw new AssertionError("wrong_issuer");
  }
  if (claims.audience !== config2.spEntityId) {
    throw new AssertionError("wrong_audience");
  }
  if (!Number.isFinite(claims.notOnOrAfter) || now >= claims.notOnOrAfter || Number.isFinite(claims.notBefore) && now < claims.notBefore) {
    throw new AssertionError("expired");
  }
  if (!claims.inResponseTo || claims.inResponseTo !== expected.requestId) {
    throw new AssertionError("bad_nonce");
  }
  if (!idp.certificatePem || !verifySignature(xml, idp.certificatePem)) {
    throw new AssertionError("bad_signature");
  }
  return claims;
}
function newRequestId() {
  return `_${randomBytes2(16).toString("hex")}`;
}
function decodeSamlResponse(b64) {
  return Buffer.from(b64, "base64").toString("utf8");
}

// server/src/app.ts
var PROGRESS_KEYS = ["quizzes", "games", "gameLevels", "videos", "resume"];
var MAX_BODY_BYTES = 4 * 1024 * 1024;
var MAX_PICTURE_CHARS = 28e5;
var SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1e3;
function isValidProfileName(name) {
  return /^[\p{L}\p{M} -]+$/u.test(name.trim()) && name.trim().length >= 2 && name.trim().length <= 20;
}
function publicProfile(user) {
  return {
    id: user.id,
    email: user.provider === "email" ? user.email : null,
    provider: user.provider,
    emailVerified: user.emailVerified,
    /** §29.1: two-step verification, off by default, email accounts only. */
    twoFactorEnabled: user.provider === "email" ? !!user.twoFactorEnabled : false,
    createdAt: user.createdAt,
    profile: user.profile
  };
}
function createApp(options) {
  const db = new JsonDb(options.dbPath);
  if (options.dbRef) options.dbRef.current = db;
  const limiter = new RateLimiter();
  const publicBase = options.publicBaseUrl ?? process.env.PUBLIC_BASE_URL ?? "http://127.0.0.1:5173";
  const sendJson = (res, status, body) => {
    const payload = JSON.stringify(body);
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
    res.end(payload);
  };
  const isSecure = (req) => req.headers["x-forwarded-proto"] === "https" || String(req.socket.encrypted ?? "") === "true";
  const readRawBody = async (req) => {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const buf = chunk;
      size += buf.length;
      if (size > MAX_BODY_BYTES) throw new Error("body_too_large");
      chunks.push(buf);
    }
    return Buffer.concat(chunks).toString("utf8");
  };
  const readBody = async (req) => {
    const text = await readRawBody(req);
    if (!text) return {};
    try {
      return JSON.parse(text);
    } catch {
      throw new Error("invalid_json");
    }
  };
  const redirectMinistryResult = (res, result) => {
    res.writeHead(302, { Location: `/#/?ministry=${result}` });
    res.end();
  };
  const sessionUser = (req) => {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies.session;
    if (!token) return null;
    const session = db.data.sessions[hashToken(token)];
    if (!session) return null;
    const now = Date.now();
    const lastSeen = session.lastSeenAt ?? session.createdAt;
    if (now - lastSeen > SESSION_TTL_MS) return null;
    if (now - lastSeen > 6e4) {
      session.lastSeenAt = now;
      db.save();
    }
    return db.userById(session.userId);
  };
  const csrfOk = (req) => {
    const cookies = parseCookies(req.headers.cookie);
    const header = req.headers["x-csrf-token"];
    return typeof cookies.csrf === "string" && cookies.csrf.length > 0 && typeof header === "string" && header === cookies.csrf;
  };
  const startSession = (res, user, req, trustDevice = false) => {
    const token = randomToken();
    const now = Date.now();
    db.data.sessions[hashToken(token)] = {
      userId: user.id,
      createdAt: now,
      lastSeenAt: now,
      uaType: classifyDevice(req.headers["user-agent"])
    };
    const secure = isSecure(req);
    const cookies = parseCookies(req.headers.cookie);
    let deviceId = cookies.device ?? "";
    const setCookies = [sessionCookie(token, secure), csrfCookie(randomToken(16), secure)];
    if (!deviceId) {
      deviceId = randomToken(16);
      setCookies.push(deviceCookie(deviceId, secure));
    }
    if (trustDevice || !user.twoFactorEnabled) {
      const hashed = hashToken(deviceId);
      const trusted = user.trustedDevices ??= [];
      if (!trusted.includes(hashed)) trusted.push(hashed);
    }
    db.save();
    res.setHeader("Set-Cookie", setCookies);
  };
  const requireAuth = (req, res) => {
    const user = sessionUser(req);
    if (!user) {
      sendJson(res, 401, { error: "unauthorized" });
      return null;
    }
    return user;
  };
  const requireCsrf = (req, res) => {
    if (!csrfOk(req)) {
      sendJson(res, 403, { error: "csrf" });
      return false;
    }
    return true;
  };
  return async (req, res) => {
    try {
      try {
        options.beforeRequest?.();
      } catch {
      }
      const url = new URL(req.url ?? "/", "http://localhost");
      const path = url.pathname;
      const method = req.method ?? "GET";
      const allowedOrigin = process.env.ALLOWED_ORIGIN ?? "";
      const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
      if (allowedOrigin && origin === allowedOrigin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
        res.setHeader("Access-Control-Allow-Credentials", "true");
        res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-CSRF-Token");
        res.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
      }
      if (method === "OPTIONS") {
        res.writeHead(204);
        res.end();
        return;
      }
      if (path === "/api/health" && method === "GET") {
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/auth/csrf" && method === "GET") {
        const cookies = parseCookies(req.headers.cookie);
        const token = cookies.csrf && cookies.csrf.length > 0 ? cookies.csrf : randomToken(16);
        res.setHeader("Set-Cookie", csrfCookie(token, isSecure(req)));
        sendJson(res, 200, { csrfToken: token });
        return;
      }
      if (path === "/api/auth/ministry/status" && method === "GET") {
        sendJson(res, 200, { configured: isMinistryConfigured() });
        return;
      }
      if (path === "/api/auth/ministry/start" && method === "GET") {
        const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "");
        const rateKey = `ministry-start|${ip}`;
        if (limiter.isBlocked(rateKey)) {
          redirectMinistryResult(res, "error");
          return;
        }
        limiter.recordFailure(rateKey);
        const config2 = getMinistryConfig();
        if (!config2) {
          res.writeHead(302, { Location: MINISTRY_PUBLIC_LOGIN_URL });
          res.end();
          return;
        }
        let ssoUrl = "";
        try {
          ssoUrl = (await fetchIdpMetadata(config2)).ssoUrl;
        } catch {
          ssoUrl = "";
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
          spEntityId: config2.spEntityId,
          acsUrl: config2.acsUrl,
          destination: ssoUrl,
          now: /* @__PURE__ */ new Date()
        });
        const target = new URL(ssoUrl);
        target.searchParams.set("SAMLRequest", encodeRedirectBinding(xml));
        target.searchParams.set("RelayState", nonce);
        const secure = isSecure(req);
        res.setHeader("Set-Cookie", [
          ministryStateCookie("ministry_state", requestId, secure),
          ministryStateCookie("ministry_nonce", nonce, secure)
        ]);
        res.writeHead(302, { Location: target.toString() });
        res.end();
        return;
      }
      if (path === "/api/auth/ministry/callback" && method === "POST") {
        const fail = () => {
          const secure2 = isSecure(req);
          res.setHeader("Set-Cookie", [
            clearMinistryCookie("ministry_state", secure2),
            clearMinistryCookie("ministry_nonce", secure2)
          ]);
          redirectMinistryResult(res, "error");
        };
        const config2 = getMinistryConfig();
        if (!config2) {
          fail();
          return;
        }
        let idp;
        try {
          idp = await fetchIdpMetadata(config2);
        } catch {
          fail();
          return;
        }
        const cookies = parseCookies(req.headers.cookie);
        const state = cookies.ministry_state ?? "";
        const nonce = cookies.ministry_nonce ?? "";
        const formText = await readRawBody(req).catch(() => "");
        const form = new URLSearchParams(formText);
        const samlResponse = form.get("SAMLResponse") ?? "";
        const relayState = form.get("RelayState") ?? "";
        if (!state || !nonce || relayState !== nonce || !samlResponse) {
          fail();
          return;
        }
        let subjectHash;
        try {
          const claims = validateAssertion(decodeSamlResponse(samlResponse), config2, idp, {
            requestId: state
          });
          subjectHash = hashToken(claims.subjectId);
        } catch (error) {
          void (error instanceof AssertionError ? error.code : "invalid");
          fail();
          return;
        }
        let user = db.userByMinistrySubject(subjectHash);
        if (!user) {
          user = {
            id: randomToken(16),
            email: "",
            passwordHash: "",
            salt: "",
            emailVerified: true,
            verifyTokenHash: null,
            resetTokenHash: null,
            resetTokenExpiresAt: null,
            provider: "ministry",
            ministrySubjectHash: subjectHash,
            createdAt: Date.now(),
            profile: {
              name: null,
              avatarId: null,
              pictureDataUrl: null,
              role: null,
              ageGroup: null,
              setupComplete: false
            }
          };
          db.data.users[user.id] = user;
          (db.data.usersByMinistrySubject ??= {})[subjectHash] = user.id;
          db.save();
        }
        const secure = isSecure(req);
        startSession(res, user, req);
        const existing = res.getHeader("Set-Cookie");
        const list = Array.isArray(existing) ? existing : existing ? [String(existing)] : [];
        res.setHeader("Set-Cookie", [
          ...list,
          clearMinistryCookie("ministry_state", secure),
          clearMinistryCookie("ministry_nonce", secure)
        ]);
        redirectMinistryResult(res, "ok");
        return;
      }
      if (path === "/api/auth/signup" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email ?? "").trim().toLowerCase();
        const password = String(body.password ?? "");
        if (!isValidEmail(email)) {
          sendJson(res, 400, { error: "email_invalid" });
          return;
        }
        if (!isStrongEnoughPassword(password)) {
          sendJson(res, 400, { error: "password_too_short" });
          return;
        }
        if (db.userByEmail(email)) {
          sendJson(res, 409, { error: "email_taken" });
          return;
        }
        const autoVerify = options.autoVerifyEmail ?? process.env.REQUIRE_EMAIL_VERIFICATION === "false";
        const salt = newSalt();
        const token = randomToken();
        const user = {
          id: randomToken(16),
          email,
          passwordHash: hashPassword(password, salt),
          salt,
          emailVerified: autoVerify,
          verifyTokenHash: autoVerify ? null : hashToken(token),
          resetTokenHash: null,
          resetTokenExpiresAt: null,
          provider: "email",
          ministrySubjectHash: null,
          twoFactorEnabled: false,
          createdAt: Date.now(),
          profile: {
            name: null,
            avatarId: null,
            pictureDataUrl: null,
            role: null,
            ageGroup: null,
            setupComplete: false,
            seenTour: false
          }
        };
        db.data.users[user.id] = user;
        db.data.usersByEmail[email] = user.id;
        db.save();
        if (!autoVerify) {
          appendOutbox(options.outboxPath, {
            to: email,
            kind: "verify",
            token,
            at: Date.now()
          });
        }
        void publicBase;
        sendJson(res, 201, { ok: true });
        return;
      }
      if (path === "/api/auth/confirm" && method === "POST") {
        const body = await readBody(req);
        const token = String(body.token ?? "");
        const hashed = hashToken(token);
        const user = Object.values(db.data.users).find((u) => u.verifyTokenHash === hashed);
        if (!user) {
          sendJson(res, 400, { error: "token_invalid" });
          return;
        }
        user.emailVerified = true;
        user.verifyTokenHash = null;
        db.save();
        startSession(res, user, req);
        sendJson(res, 200, { ok: true, profile: publicProfile(user) });
        return;
      }
      if (path === "/api/auth/resend" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email ?? "").trim().toLowerCase();
        const user = db.userByEmail(email);
        if (user && !user.emailVerified) {
          const token = randomToken();
          user.verifyTokenHash = hashToken(token);
          db.save();
          appendOutbox(options.outboxPath, { to: email, kind: "verify", token, at: Date.now() });
        }
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/auth/signin" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email ?? "").trim().toLowerCase();
        const password = String(body.password ?? "");
        const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "");
        const rateKey = `${email}|${ip}`;
        const user = db.userByEmail(email);
        if (limiter.isBlocked(rateKey)) {
          if (user && user.provider === "email") {
            const now = Date.now();
            if (!user.lastSecurityAlertAt || now - user.lastSecurityAlertAt > 60 * 60 * 1e3) {
              user.lastSecurityAlertAt = now;
              db.save();
              appendOutbox(options.outboxPath, { to: email, kind: "alert", token: "", at: now });
            }
          }
          sendJson(res, 429, { error: "too_many_attempts" });
          return;
        }
        const ok = user !== null && user.provider === "email" && verifyPassword(password, user.salt, user.passwordHash);
        if (!user || !ok) {
          limiter.recordFailure(rateKey);
          sendJson(res, 401, { error: "wrong_credentials" });
          return;
        }
        if (!user.emailVerified) {
          sendJson(res, 403, { error: "email_not_verified" });
          return;
        }
        limiter.clear(rateKey);
        if (user.provider === "email" && user.twoFactorEnabled) {
          const cookies = parseCookies(req.headers.cookie);
          const deviceId = cookies.device ?? "";
          const trusted = deviceId.length > 0 && (user.trustedDevices ?? []).includes(hashToken(deviceId));
          if (!trusted) {
            const code = newTwoFactorCode();
            const now = Date.now();
            user.twoFactorCodeHash = hashToken(code);
            user.twoFactorExpiresAt = now + 10 * 60 * 1e3;
            db.save();
            appendOutbox(options.outboxPath, {
              to: email,
              kind: "twofactor",
              token: code,
              at: now
            });
            sendJson(res, 200, { ok: true, needsSecondFactor: true });
            return;
          }
        }
        startSession(res, user, req);
        sendJson(res, 200, { ok: true, profile: publicProfile(user) });
        return;
      }
      if (path === "/api/auth/forgot" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email ?? "").trim().toLowerCase();
        const user = db.userByEmail(email);
        if (user && user.provider === "email") {
          const token = randomToken();
          user.resetTokenHash = hashToken(token);
          user.resetTokenExpiresAt = Date.now() + 60 * 60 * 1e3;
          db.save();
          appendOutbox(options.outboxPath, { to: email, kind: "reset", token, at: Date.now() });
        }
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/auth/reset" && method === "POST") {
        const body = await readBody(req);
        const token = String(body.token ?? "");
        const password = String(body.password ?? "");
        if (!isStrongEnoughPassword(password)) {
          sendJson(res, 400, { error: "password_too_short" });
          return;
        }
        const hashed = hashToken(token);
        const user = Object.values(db.data.users).find((u) => u.resetTokenHash === hashed);
        if (!user || !user.resetTokenExpiresAt || user.resetTokenExpiresAt < Date.now()) {
          sendJson(res, 400, { error: "token_invalid" });
          return;
        }
        user.salt = newSalt();
        user.passwordHash = hashPassword(password, user.salt);
        user.resetTokenHash = null;
        user.resetTokenExpiresAt = null;
        for (const [tokenHash, session] of Object.entries(db.data.sessions)) {
          if (session.userId === user.id) delete db.data.sessions[tokenHash];
        }
        db.save();
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/auth/me" && method === "GET") {
        const user = requireAuth(req, res);
        if (!user) return;
        sendJson(res, 200, { profile: publicProfile(user) });
        return;
      }
      if (path === "/api/auth/logout" && method === "POST") {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const cookies = parseCookies(req.headers.cookie);
        if (cookies.session) delete db.data.sessions[hashToken(cookies.session)];
        db.save();
        res.setHeader("Set-Cookie", clearSessionCookies(isSecure(req)));
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/auth/change-password" && method === "POST") {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const body = await readBody(req);
        const current = String(body.currentPassword ?? "");
        const next = String(body.newPassword ?? "");
        if (user.provider !== "email" || !verifyPassword(current, user.salt, user.passwordHash)) {
          sendJson(res, 401, { error: "wrong_credentials" });
          return;
        }
        if (!isStrongEnoughPassword(next)) {
          sendJson(res, 400, { error: "password_too_short" });
          return;
        }
        user.salt = newSalt();
        user.passwordHash = hashPassword(next, user.salt);
        const currentCookies = parseCookies(req.headers.cookie);
        const currentHash = currentCookies.session ? hashToken(currentCookies.session) : "";
        for (const [tokenHash, session] of Object.entries(db.data.sessions)) {
          if (session.userId === user.id && tokenHash !== currentHash) {
            delete db.data.sessions[tokenHash];
          }
        }
        db.save();
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/auth/two-factor/verify" && method === "POST") {
        const body = await readBody(req);
        const email = String(body.email ?? "").trim().toLowerCase();
        const code = String(body.code ?? "").trim();
        const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "");
        const rateKey = `2fa|${email}|${ip}`;
        if (limiter.isBlocked(rateKey)) {
          sendJson(res, 429, { error: "too_many_attempts" });
          return;
        }
        const user = db.userByEmail(email);
        const now = Date.now();
        const ok = user !== null && user.provider === "email" && !!user.twoFactorEnabled && !!user.twoFactorCodeHash && !!user.twoFactorExpiresAt && user.twoFactorExpiresAt >= now && /^\d{6}$/.test(code) && hashToken(code) === user.twoFactorCodeHash;
        if (!user || !ok) {
          limiter.recordFailure(rateKey);
          sendJson(res, 401, { error: "two_factor_invalid" });
          return;
        }
        limiter.clear(rateKey);
        user.twoFactorCodeHash = null;
        user.twoFactorExpiresAt = null;
        startSession(res, user, req, true);
        sendJson(res, 200, { ok: true, profile: publicProfile(user) });
        return;
      }
      if (path === "/api/auth/two-factor/toggle" && method === "POST") {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        if (user.provider !== "email") {
          sendJson(res, 403, { error: "not_applicable" });
          return;
        }
        const body = await readBody(req);
        user.twoFactorEnabled = body.enabled === true;
        if (!user.twoFactorEnabled) {
          user.twoFactorCodeHash = null;
          user.twoFactorExpiresAt = null;
        }
        db.save();
        sendJson(res, 200, { ok: true, twoFactorEnabled: !!user.twoFactorEnabled });
        return;
      }
      if (path === "/api/auth/devices" && method === "GET") {
        const user = requireAuth(req, res);
        if (!user) return;
        const cookies = parseCookies(req.headers.cookie);
        const currentHash = cookies.session ? hashToken(cookies.session) : "";
        const devices = Object.entries(db.data.sessions).filter(([, session]) => session.userId === user.id).map(([tokenHash, session]) => ({
          createdAt: session.createdAt,
          lastSeenAt: session.lastSeenAt ?? session.createdAt,
          type: session.uaType ?? "desktop",
          current: tokenHash === currentHash
        })).sort((a, b) => b.lastSeenAt - a.lastSeenAt);
        sendJson(res, 200, { devices });
        return;
      }
      if (path === "/api/auth/devices/logout-all" && method === "POST") {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        for (const [tokenHash, session] of Object.entries(db.data.sessions)) {
          if (session.userId === user.id) delete db.data.sessions[tokenHash];
        }
        db.save();
        res.setHeader("Set-Cookie", clearSessionCookies(isSecure(req)));
        sendJson(res, 200, { ok: true });
        return;
      }
      if (path === "/api/profile" && method === "PATCH") {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const body = await readBody(req);
        if (typeof body.name === "string") {
          if (!isValidProfileName(body.name)) {
            sendJson(res, 400, { error: "name_invalid" });
            return;
          }
          user.profile.name = body.name.trim();
        }
        if (typeof body.avatarId === "string" || body.avatarId === null) {
          user.profile.avatarId = body.avatarId;
        }
        if (typeof body.pictureDataUrl === "string") {
          if (!body.pictureDataUrl.startsWith("data:image/") || body.pictureDataUrl.length > MAX_PICTURE_CHARS) {
            sendJson(res, 400, { error: "picture_too_large" });
            return;
          }
          user.profile.pictureDataUrl = body.pictureDataUrl;
        }
        if (body.pictureDataUrl === null) user.profile.pictureDataUrl = null;
        if (body.role === "child" || body.role === "parent") {
          user.profile.role = body.role;
          if (body.role === "parent") user.profile.ageGroup = null;
        }
        if (typeof body.ageGroup === "string" || body.ageGroup === null) {
          user.profile.ageGroup = body.ageGroup;
        }
        if (typeof body.setupComplete === "boolean") {
          user.profile.setupComplete = body.setupComplete;
        }
        if (typeof body.seenTour === "boolean") {
          user.profile.seenTour = body.seenTour;
        }
        db.save();
        sendJson(res, 200, { profile: publicProfile(user) });
        return;
      }
      if (path === "/api/profile/progress" && method === "POST") {
        const user = requireAuth(req, res);
        if (!user) return;
        if (!requireCsrf(req, res)) return;
        const body = await readBody(req);
        const entries = body.entries ?? {};
        const stored = db.data.progress[user.id] ??= {};
        const conflicts = [];
        for (const key of PROGRESS_KEYS) {
          const incoming = entries[key];
          if (!incoming || typeof incoming.updatedAt !== "number") continue;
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
      if (path === "/api/account" && method === "DELETE") {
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
        res.setHeader("Set-Cookie", clearSessionCookies(isSecure(req)));
        sendJson(res, 200, { ok: true });
        return;
      }
      sendJson(res, 404, { error: "not_found" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "server_error";
      if (message === "body_too_large") {
        sendJson(res, 413, { error: "body_too_large" });
        return;
      }
      if (message === "invalid_json") {
        sendJson(res, 400, { error: "invalid_json" });
        return;
      }
      sendJson(res, 500, { error: "server_error" });
    }
  };
}

// api/_handler.ts
var DB_TMP = "/tmp/karni-auth-db.json";
var OUTBOX_TMP = "/tmp/karni-outbox.json";
var DB_BLOB = "karni-auth-db.json";
var OUTBOX_BLOB = "karni-outbox.json";
var appPromise = null;
async function downloadToTmp(pathname, dest) {
  try {
    const result = await get(pathname, { access: "private" });
    if (result?.stream) {
      const text = await new Response(result.stream).text();
      if (text) writeFileSync2(dest, text, "utf8");
    }
  } catch {
  }
}
async function uploadFromTmp(pathname, src) {
  try {
    if (!existsSync2(src)) return;
    const content = readFileSync2(src);
    await put(pathname, content, {
      access: "private",
      allowOverwrite: true,
      contentType: "application/json"
    });
  } catch {
  }
}
var dbRef = {};
function mergeDownloadedDb() {
  const db = dbRef.current;
  if (!db || !existsSync2(DB_TMP)) return;
  try {
    const parsed = JSON.parse(readFileSync2(DB_TMP, "utf8"));
    mergeDbData(db.data, parsed);
    db.save();
  } catch {
  }
}
function ensureApp() {
  if (!appPromise) {
    appPromise = (async () => {
      await downloadToTmp(DB_BLOB, DB_TMP);
      await downloadToTmp(OUTBOX_BLOB, OUTBOX_TMP);
      return createApp({
        dbPath: DB_TMP,
        outboxPath: OUTBOX_TMP,
        publicBaseUrl: process.env.PUBLIC_BASE_URL,
        dbRef,
        beforeRequest: mergeDownloadedDb
      });
    })();
  }
  return appPromise;
}
async function handler(req, res) {
  const app = await ensureApp();
  await downloadToTmp(DB_BLOB, DB_TMP);
  await new Promise((resolve) => {
    const originalEnd = res.end.bind(res);
    let finished = false;
    res.end = ((...args) => {
      if (finished) {
        return originalEnd(...args);
      }
      finished = true;
      void Promise.all([
        uploadFromTmp(DB_BLOB, DB_TMP),
        uploadFromTmp(OUTBOX_BLOB, OUTBOX_TMP)
      ]).catch(() => void 0).then(() => resolve(originalEnd(...args)));
      return res;
    });
    app(req, res);
  });
}
var config = { maxDuration: 30 };
export {
  config,
  handler as default
};
