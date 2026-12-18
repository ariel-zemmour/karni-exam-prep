import type { IncomingMessage, ServerResponse } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { get, put } from '@vercel/blob';
import { createApp } from '../server/src/app';
import { mergeDbData } from '../server/src/db';
import type { DbShape, JsonDb } from '../server/src/db';

/**
 * Vercel Function entry for the auth/profile service (§23.9 + §26 fix):
 * the same createApp handler used by the standalone server, with its
 * JSON database persisted to Vercel Blob (loaded at cold start into
 * /tmp, uploaded back after every response).
 */
const DB_TMP = '/tmp/karni-auth-db.json';
const OUTBOX_TMP = '/tmp/karni-outbox.json';
const DB_BLOB = 'karni-auth-db.json';
const OUTBOX_BLOB = 'karni-outbox.json';

type Handler = (req: IncomingMessage, res: ServerResponse) => void;

let appPromise: Promise<Handler> | null = null;

async function downloadToTmp(pathname: string, dest: string): Promise<void> {
  try {
    const result = await get(pathname, { access: 'private' });
    if (result?.stream) {
      const text = await new Response(result.stream).text();
      if (text) writeFileSync(dest, text, 'utf8');
    }
  } catch {
    /* first run: no blob yet, start empty */
  }
}

async function uploadFromTmp(pathname: string, src: string): Promise<void> {
  try {
    if (!existsSync(src)) return;
    const content = readFileSync(src);
    await put(pathname, content, {
      access: 'private',
      allowOverwrite: true,
      contentType: 'application/json',
    });
  } catch {
    /* persistence is best-effort per request; next request retries */
  }
}

const dbRef: { current?: JsonDb } = {};

/**
 * §30.4 multi-instance consistency: before each request, merge the
 * just-downloaded Blob snapshot into the live DB (other concurrent
 * function instances may have written since this instance loaded),
 * then persist the merged state back to the tmp file for upload.
 */
function mergeDownloadedDb(): void {
  const db = dbRef.current;
  if (!db || !existsSync(DB_TMP)) return;
  try {
    const parsed = JSON.parse(readFileSync(DB_TMP, 'utf8')) as DbShape;
    mergeDbData(db.data, parsed);
    db.save();
  } catch {
    /* unreadable snapshot: keep serving the local state */
  }
}

function ensureApp(): Promise<Handler> {
  if (!appPromise) {
    appPromise = (async () => {
      await downloadToTmp(DB_BLOB, DB_TMP);
      await downloadToTmp(OUTBOX_BLOB, OUTBOX_TMP);
      return createApp({
        dbPath: DB_TMP,
        outboxPath: OUTBOX_TMP,
        publicBaseUrl: process.env.PUBLIC_BASE_URL,
        dbRef,
        beforeRequest: mergeDownloadedDb,
      });
    })();
  }
  return appPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const app = await ensureApp();
  // Refresh from Blob so this instance merges other instances' writes
  // (mergeDownloadedDb runs inside the app before handling).
  await downloadToTmp(DB_BLOB, DB_TMP);
  await new Promise<void>((resolve) => {
    const originalEnd = res.end.bind(res) as (
      ...args: Parameters<ServerResponse['end']>
    ) => ServerResponse;
    let finished = false;
    res.end = ((...args: Parameters<ServerResponse['end']>) => {
      if (finished) {
        return originalEnd(...args);
      }
      finished = true;
      void Promise.all([
        uploadFromTmp(DB_BLOB, DB_TMP),
        uploadFromTmp(OUTBOX_BLOB, OUTBOX_TMP),
      ])
        .catch(() => undefined)
        .then(() => resolve(originalEnd(...args) as unknown as void));
      return res;
    }) as ServerResponse['end'];
    app(req, res);
  });
}

export const config = { maxDuration: 30 };
