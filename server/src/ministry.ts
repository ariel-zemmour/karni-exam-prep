/**
 * Ministry of Education identity provider adapter (§23.4).
 *
 * Configuration comes ONLY from environment variables that the site
 * owner fills in after agreeing with the Ministry (or the official
 * identity provider the Ministry uses). No endpoints or client IDs are
 * hard-coded here. Until every required variable is set, the adapter
 * reports itself unconfigured and the UI shows the Hebrew notice.
 */
export interface MinistryConfig {
  clientId: string;
  redirectUrl: string;
  authorizeUrl: string;
  tokenUrl: string;
  userinfoUrl: string;
}

export function getMinistryConfig(): MinistryConfig | null {
  const clientId = process.env.MINISTRY_CLIENT_ID ?? '';
  const redirectUrl = process.env.MINISTRY_REDIRECT_URL ?? '';
  const authorizeUrl = process.env.MINISTRY_AUTHORIZE_URL ?? '';
  const tokenUrl = process.env.MINISTRY_TOKEN_URL ?? '';
  const userinfoUrl = process.env.MINISTRY_USERINFO_URL ?? '';
  if (!clientId || !redirectUrl || !authorizeUrl || !tokenUrl || !userinfoUrl) {
    return null;
  }
  return { clientId, redirectUrl, authorizeUrl, tokenUrl, userinfoUrl };
}

export function isMinistryConfigured(): boolean {
  return getMinistryConfig() !== null;
}
