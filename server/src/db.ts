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
