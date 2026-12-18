import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  emailVerified: boolean;
  verifyTokenHash: string | null;
  resetTokenHash: string | null;
  resetTokenExpiresAt: number | null;
  provider: 'email' | 'ministry';
  /** Hashed Ministry subject identifier (§28.2) — never the raw value, never a national ID. */
  ministrySubjectHash?: string | null;
  /** Optional two-step verification (§29.1): off by default, email accounts only. */
  twoFactorEnabled?: boolean;
  twoFactorCodeHash?: string | null;
  twoFactorExpiresAt?: number | null;
  /** Hashed trusted-device ids (from the httpOnly device cookie). */
  trustedDevices?: string[];
  lastSecurityAlertAt?: number | null;
  createdAt: number;
  profile: {
    name: string | null;
    avatarId: string | null;
    pictureDataUrl: string | null;
    role: 'child' | 'parent' | null;
    ageGroup: string | null;
    setupComplete: boolean;
    /** §39.4: site tour seen (surfaced in publicProfile via profile). */
    seenTour?: boolean;
  };
}

export interface ProgressEntry {
  value: unknown;
  updatedAt: number;
}

export type DeviceType = 'mobile' | 'tablet' | 'desktop';

export interface SessionRecord {
  userId: string;
  createdAt: number;
  /** Sliding expiry (§29.4): session dies after 30 days without activity. */
  lastSeenAt?: number;
  uaType?: DeviceType;
}

export interface DbShape {
  users: Record<string, UserRecord>;
  usersByEmail: Record<string, string>;
  usersByMinistrySubject: Record<string, string>;
  sessions: Record<string, SessionRecord>;
  progress: Record<string, Record<string, ProgressEntry>>;
}

const EMPTY: DbShape = {
  users: {},
  usersByEmail: {},
  usersByMinistrySubject: {},
  sessions: {},
  progress: {},
};

export class JsonDb {
  data: DbShape;
  private readonly filePath: string;

  constructor(filePath: string) {
    this.filePath = filePath;
    if (existsSync(filePath)) {
      try {
        const parsed = JSON.parse(readFileSync(filePath, 'utf8')) as DbShape;
        this.data = { ...EMPTY, ...parsed };
      } catch {
        this.data = structuredClone(EMPTY);
      }
    } else {
      this.data = structuredClone(EMPTY);
    }
  }

  save(): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    const tmp = `${this.filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    renameSync(tmp, this.filePath);
  }

  userByEmail(email: string): UserRecord | null {
    const id = this.data.usersByEmail[email.toLowerCase()];
    return id ? (this.data.users[id] ?? null) : null;
  }

  userById(id: string): UserRecord | null {
    return this.data.users[id] ?? null;
  }

  userByMinistrySubject(subjectHash: string): UserRecord | null {
    const id = this.data.usersByMinistrySubject?.[subjectHash];
    if (id) return this.data.users[id] ?? null;
    // Tolerate records written before the index existed.
    return (
      Object.values(this.data.users).find((u) => u.ministrySubjectHash === subjectHash) ?? null
    );
  }
}

/**
 * Union-merge a freshly downloaded DB snapshot into the live one
 * (§30.4 multi-instance safety): concurrent function instances each
 * hold an in-memory copy, so before handling a request the instance
 * merges the latest Blob state. Users/sessions/indexes are unioned;
 * progress keeps the newer entry per key (last-write-wins, §23.9).
 * A record deleted on another instance may briefly reappear — an
 * accepted trade-off at this scale vs. sessions vanishing outright.
 */
export function mergeDbData(target: DbShape, source: DbShape): void {
  for (const [id, user] of Object.entries(source.users ?? {})) {
    if (!target.users[id]) target.users[id] = user;
  }
  Object.assign(target.usersByEmail, source.usersByEmail ?? {});
  Object.assign(target.usersByMinistrySubject, source.usersByMinistrySubject ?? {});
  for (const [tokenHash, session] of Object.entries(source.sessions ?? {})) {
    if (!target.sessions[tokenHash]) target.sessions[tokenHash] = session;
  }
  for (const [userId, entries] of Object.entries(source.progress ?? {})) {
    const mine = (target.progress[userId] ??= {});
    for (const [key, entry] of Object.entries(entries)) {
      const existing = mine[key];
      if (!existing || entry.updatedAt > existing.updatedAt) mine[key] = entry;
    }
  }
}

export interface OutboxEntry {
  to: string;
  kind: 'verify' | 'reset' | 'twofactor' | 'alert';
  token: string;
  at: number;
}

export function appendOutbox(outboxPath: string, entry: OutboxEntry): void {
  mkdirSync(dirname(outboxPath), { recursive: true });
  let items: OutboxEntry[] = [];
  if (existsSync(outboxPath)) {
    try {
      const parsed = JSON.parse(readFileSync(outboxPath, 'utf8')) as unknown;
      if (Array.isArray(parsed)) items = parsed as OutboxEntry[];
    } catch {
      items = [];
    }
  }
  items.push(entry);
  writeFileSync(outboxPath, JSON.stringify(items, null, 2), 'utf8');
}

export function readOutbox(outboxPath: string): OutboxEntry[] {
  if (!existsSync(outboxPath)) return [];
  try {
    const parsed = JSON.parse(readFileSync(outboxPath, 'utf8')) as unknown;
    return Array.isArray(parsed) ? (parsed as OutboxEntry[]) : [];
  } catch {
    return [];
  }
}
