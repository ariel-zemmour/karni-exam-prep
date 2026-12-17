import { createPublicKey, createVerify, randomBytes, X509Certificate } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { MINISTRY_PUBLIC_LOGIN_URL } from '../../src/config/ministry';

/**
 * Ministry of Education SAML adapter (§28). All values come from
 * environment variables issued by the Ministry after the site is
 * registered as a service provider — nothing is hard-coded here.
 * Until they are set, the start endpoint redirects to the public
 * Ministry login page (the single allowed literal constant).
 */
export { MINISTRY_PUBLIC_LOGIN_URL };

export interface MinistryConfig {
  spEntityId: string;
  acsUrl: string;
  idpMetadataUrl: string;
  idpEntityId?: string;
  idpSsoUrl?: string;
  idpCertPem?: string;
}

export function getMinistryConfig(): MinistryConfig | null {
  const spEntityId = process.env.MINISTRY_SP_ENTITY_ID ?? '';
  const acsUrl = process.env.MINISTRY_ACS_URL ?? '';
  const idpMetadataUrl = process.env.MINISTRY_IDP_METADATA_URL ?? '';
  if (!spEntityId || !acsUrl || !idpMetadataUrl) return null;
  return {
    spEntityId,
    acsUrl,
    idpMetadataUrl,
    idpEntityId: process.env.MINISTRY_IDP_ENTITY_ID || undefined,
    idpSsoUrl: process.env.MINISTRY_IDP_SSO_URL || undefined,
    idpCertPem: process.env.MINISTRY_IDP_CERT || undefined,
  };
}

export function isMinistryConfigured(): boolean {
  return getMinistryConfig() !== null;
}

export interface IdpMetadata {
  entityId: string;
  ssoUrl: string;
  certificatePem: string | null;
}

let metadataCache: { at: number; value: IdpMetadata } | null = null;

function pemFromBase64(b64: string): string {
  const lines = b64.match(/.{1,64}/g) ?? [];
  return `-----BEGIN CERTIFICATE-----\n${lines.join('\n')}\n-----END CERTIFICATE-----`;
}

/** Fetch and parse the IdP metadata (entityID, SSO endpoint, signing cert). */
export async function fetchIdpMetadata(config: MinistryConfig): Promise<IdpMetadata> {
  if (metadataCache && Date.now() - metadataCache.at < 10 * 60 * 1000) {
    return metadataCache.value;
  }
  const res = await fetch(config.idpMetadataUrl, {
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error('metadata_fetch_failed');
  const xml = await res.text();
  const entityId =
    config.idpEntityId ??
    xml.match(/entityID="([^"]+)"/)?.[1] ??
    '';
  const ssoMatch =
    xml.match(
      /SingleSignOnService[^>]*Binding="[^"]*HTTP-Redirect"[^>]*Location="([^"]+)"/i,
    ) ??
    xml.match(/SingleSignOnService[^>]*Location="([^"]+)"/i) ??
    xml.match(/Location="([^"]+)"/i);
  const ssoUrl = config.idpSsoUrl ?? ssoMatch?.[1] ?? '';
  const certB64 = xml.match(/<[^>]*X509Certificate[^>]*>([^<]+)</i)?.[1]?.replace(/\s+/g, '');
  const value: IdpMetadata = {
    entityId,
    ssoUrl,
    certificatePem: config.idpCertPem ?? (certB64 ? pemFromBase64(certB64) : null),
  };
  metadataCache = { at: Date.now(), value };
  return value;
}

export function buildAuthnRequestXml(params: {
  requestId: string;
  spEntityId: string;
  acsUrl: string;
  destination: string;
  now: Date;
}): string {
  const instant = params.now.toISOString();
  return (
    `<samlp:AuthnRequest xmlns:samlp="urn:oasis:names:tc:SAML:2.0:protocol" ` +
    `xmlns:saml="urn:oasis:names:tc:SAML:2.0:assertion" ID="${params.requestId}" Version="2.0" ` +
    `IssueInstant="${instant}" Destination="${params.destination}" AssertionConsumerServiceURL="${params.acsUrl}">` +
    `<saml:Issuer>${params.spEntityId}</saml:Issuer>` +
    `<samlp:NameIDPolicy Format="urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified" AllowCreate="true"/>` +
    `</samlp:AuthnRequest>`
  );
}

/** SAML HTTP-Redirect binding encoding of the AuthnRequest (DEFLATE + base64). */
export function encodeRedirectBinding(xml: string): string {
  return deflateRawSync(Buffer.from(xml, 'utf8')).toString('base64');
}

export interface AssertionClaims {
  subjectId: string;
  issuer: string;
  audience: string;
  notBefore: number;
  notOnOrAfter: number;
  inResponseTo: string | null;
}

export class AssertionError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

function parseClaims(xml: string): AssertionClaims {
  const issuer = xml.match(/<[^>]*Issuer[^>]*>([^<]+)</i)?.[1]?.trim() ?? '';
  const audience = xml.match(/<[^>]*Audience[^>]*>([^<]+)</i)?.[1]?.trim() ?? '';
  const nameId = xml.match(/<[^>]*NameID[^>]*>([^<]+)</i)?.[1]?.trim() ?? '';
  const conditions = xml.match(/<[^>]*Conditions[^>]*NotBefore="([^"]+)"[^>]*NotOnOrAfter="([^"]+)"/i);
  const confirmation = xml.match(
    /<[^>]*SubjectConfirmationData[^>]*NotOnOrAfter="([^"]+)"[^>]*InResponseTo="([^"]+)"/i,
  );
  const confirmationAlt = xml.match(
    /<[^>]*SubjectConfirmationData[^>]*InResponseTo="([^"]+)"[^>]*NotOnOrAfter="([^"]+)"/i,
  );
  const notOnOrAfterText =
    confirmation?.[1] ?? confirmationAlt?.[2] ?? conditions?.[2] ?? '';
  return {
    subjectId: nameId,
    issuer,
    audience,
    notBefore: conditions ? Date.parse(conditions[1]) : Number.NaN,
    notOnOrAfter: Date.parse(notOnOrAfterText),
    inResponseTo: confirmation?.[2] ?? confirmationAlt?.[1] ?? null,
  };
}

function toPublicKey(certPem: string) {
  try {
    return new X509Certificate(certPem).publicKey;
  } catch {
    return createPublicKey(certPem);
  }
}

function signedInfoCandidates(xml: string): string[] {
  const match = xml.match(/<[^>]*SignedInfo[\s\S]*?<\/[^>]*SignedInfo>/i);
  if (!match) return [];
  const raw = match[0];
  const sortAttrs = (text: string) =>
    text.replace(/<([^>\s]+)((?:\s+[^>]*?)?)(\/?)>/g, (_m, tag: string, attrs: string, slash: string) => {
      const own = attrs.trim();
      if (!own) return `<${tag}${slash}>`;
      const parts = own.match(/[^\s=]+\s*=\s*"[^"]*"|[^\s=]+\s*=\s*'[^']*'/g) ?? [];
      parts.sort();
      return `<${tag} ${parts.join(' ')}${slash}>`;
    });
  const sorted = sortAttrs(raw);
  const candidates = new Set<string>([raw, sorted]);
  // Inclusive canonicalization also carries in-scope ancestor namespaces;
  // approximate by prepending xmlns declarations found on ancestors.
  const ancestorDecls = [...xml.matchAll(/\sxmlns(?::[A-Za-z0-9_-]+)?="[^"]+"/g)].map((m) => m[0]);
  if (ancestorDecls.length > 0) {
    const withDecls = sorted.replace(/<([^>\s]+)/, (_m, tag: string) => `<${tag}${ancestorDecls.join('')}`);
    candidates.add(withDecls);
  }
  return [...candidates];
}

function verifySignature(xml: string, certificatePem: string): boolean {
  const signatureB64 =
    xml.match(/<[^>]*SignatureValue[^>]*>([^<]+)</i)?.[1]?.replace(/\s+/g, '') ?? '';
  if (!signatureB64) return false;
  let publicKey;
  try {
    publicKey = toPublicKey(certificatePem);
  } catch {
    return false;
  }
  const signature = Buffer.from(signatureB64, 'base64');
  for (const candidate of signedInfoCandidates(xml)) {
    try {
      const verifier = createVerify('RSA-SHA256');
      verifier.update(candidate, 'utf8');
      if (verifier.verify(publicKey, signature)) return true;
    } catch {
      /* try next candidate form */
    }
  }
  return false;
}

/**
 * Validate a SAML assertion (§28.2): issuer, audience, timestamps,
 * InResponseTo (state/nonce binding) and signature. Throws
 * AssertionError with a stable code; never logs the assertion itself.
 */
export function validateAssertion(
  xml: string,
  config: MinistryConfig,
  idp: IdpMetadata,
  expected: { requestId: string; now?: number },
): AssertionClaims {
  const claims = parseClaims(xml);
  const now = expected.now ?? Date.now();
  if (!claims.subjectId) throw new AssertionError('missing_subject');
  if (idp.entityId && claims.issuer !== idp.entityId) {
    throw new AssertionError('wrong_issuer');
  }
  if (claims.audience !== config.spEntityId) {
    throw new AssertionError('wrong_audience');
  }
  if (
    !Number.isFinite(claims.notOnOrAfter) ||
    now >= claims.notOnOrAfter ||
    (Number.isFinite(claims.notBefore) && now < claims.notBefore)
  ) {
    throw new AssertionError('expired');
  }
  if (!claims.inResponseTo || claims.inResponseTo !== expected.requestId) {
    throw new AssertionError('bad_nonce');
  }
  if (!idp.certificatePem || !verifySignature(xml, idp.certificatePem)) {
    throw new AssertionError('bad_signature');
  }
  return claims;
}

export function newRequestId(): string {
  return `_${randomBytes(16).toString('hex')}`;
}

export function decodeSamlResponse(b64: string): string {
  return Buffer.from(b64, 'base64').toString('utf8');
}
