export type ProfileRole = 'child' | 'parent';

export interface ServerProfile {
  id: string;
  email: string | null;
  provider: 'email' | 'ministry';
  emailVerified: boolean;
  /** §29.1 two-step verification state (email accounts; off by default). */
  twoFactorEnabled: boolean;
  createdAt: number;
  profile: {
    name: string | null;
    avatarId: string | null;
    pictureDataUrl: string | null;
    role: ProfileRole | null;
    ageGroup: string | null;
    setupComplete: boolean;
    /** §39.4 tour-seen flag stored with the account. */
    seenTour: boolean;
  };
}

/** Client-side profile state (no password, no session token — cookie only). */
export interface AuthProfile {
  id: string;
  /** Account email (parent accounts); null for child profiles' own field. */
  email: string | null;
  provider: 'email' | 'ministry';
  name: string;
  avatarId: string | null;
  pictureDataUrl: string | null;
  role: ProfileRole | null;
  ageGroup: string | null;
  setupComplete: boolean;
  twoFactorEnabled: boolean;
  seenTour: boolean;
  createdAt: number;
  importedProgress: boolean;
}

export interface DeviceInfo {
  createdAt: number;
  lastSeenAt: number;
  type: 'mobile' | 'tablet' | 'desktop';
  current: boolean;
}

export interface ProgressEntryData {
  value: unknown;
  updatedAt: number;
}
