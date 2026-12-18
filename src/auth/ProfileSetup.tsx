import { useState } from 'react';
import { he } from '../i18n/he';
import { AGE_GROUPS } from '../config/ages';
import AvatarPicker from './AvatarPicker';
import { authErrorText } from './errors';
import { updateServerProfile } from './providers/email';
import { authProfileFromServer, getAuthProfile, setAuthProfile, syncSidebarName, validateProfileName } from './profile';
import type { AuthProfile, ProfileRole, ServerProfile } from './types';

interface ProfileSetupProps {
  onDone: (profile: AuthProfile) => void;
}

/**
 * First-sign-in profile setup (§23.5): name (skippable), picture, role.
 * The name step is the only skippable one (default name stays "ילד/ה").
 */
export default function ProfileSetup({ onDone }: ProfileSetupProps) {
  const existing = getAuthProfile();
  const [step, setStep] = useState(1);
  const [name, setName] = useState(existing?.name ?? '');
  const [nameError, setNameError] = useState<string | null>(null);
  const [avatarId, setAvatarId] = useState<string | null>(existing?.avatarId ?? 'bear-01');
  const [pictureDataUrl, setPictureDataUrl] = useState<string | null>(existing?.pictureDataUrl ?? null);
  const [role, setRole] = useState<ProfileRole>('child');
  const [ageGroup, setAgeGroup] = useState<string>('7-8');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (finalName: string) => {
    setBusy(true);
    setError(null);
    try {
      const result = await updateServerProfile({
        name: finalName,
        avatarId: pictureDataUrl ? null : avatarId,
        pictureDataUrl,
        role,
        ageGroup: role === 'child' ? ageGroup : null,
        setupComplete: true,
      });
      const profile = authProfileFromServer(result.profile as ServerProfile);
      setAuthProfile(profile);
      syncSidebarName(profile);
      onDone(profile);
    } catch (err) {
      setError(authErrorText(err));
    } finally {
      setBusy(false);
    }
  };

  const nextFromName = (skip: boolean) => {
    if (skip) {
      setName(he.profile.roleChild);
      setNameError(null);
      setStep(2);
      return;
    }
    if (!validateProfileName(name)) {
      setNameError(he.profile.nameInvalid);
      return;
    }
    setNameError(null);
    setStep(2);
  };

  return (
    <div>
      {step === 1 ? (
        <div>
          <label htmlFor="profile-setup-name" className="field-label">
            {he.profile.name}
          </label>
          <input
            id="profile-setup-name"
            type="text"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
            aria-describedby="profile-name-hint"
          />
          <p id="profile-name-hint" className="field-hint">
            {he.profile.nameHint}
          </p>
          {nameError ? (
            <p className="field-error" role="alert">
              {nameError}
            </p>
          ) : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="button" className="button primary" onClick={() => nextFromName(false)}>
              {he.profile.next}
            </button>
            <button type="button" className="button" onClick={() => nextFromName(true)}>
              {he.profile.skipName}
            </button>
          </div>
        </div>
      ) : step === 2 ? (
        <div>
          <p className="field-label">{he.profile.picture}</p>
          <AvatarPicker
            avatarId={avatarId}
            pictureDataUrl={pictureDataUrl}
            onAvatarChange={setAvatarId}
            onPictureChange={setPictureDataUrl}
          />
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="button" className="button" onClick={() => setStep(1)}>
              {he.profile.back}
            </button>
            <button type="button" className="button primary" onClick={() => setStep(3)}>
              {he.profile.next}
            </button>
          </div>
        </div>
      ) : (
        <div>
          <p className="field-label" id="profile-role-label">
            {he.profile.role}
          </p>
          <div className="chip-row" role="radiogroup" aria-labelledby="profile-role-label">
            <button
              type="button"
              role="radio"
              aria-checked={role === 'child'}
              className={role === 'child' ? 'chip-button active' : 'chip-button'}
              onClick={() => setRole('child')}
            >
              {he.profile.roleChild}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={role === 'parent'}
              className={role === 'parent' ? 'chip-button active' : 'chip-button'}
              onClick={() => setRole('parent')}
            >
              {he.profile.roleParent}
            </button>
          </div>
          {role === 'child' ? (
            <div style={{ marginTop: 12 }}>
              <label htmlFor="profile-age-group" className="field-label">
                {he.profile.ageGroup}
              </label>
              <select
                id="profile-age-group"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
              >
                {AGE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g === '7-8'
                      ? he.profile.ageGroup78
                      : g === '9'
                        ? he.profile.ageGroup9
                        : g === '10'
                          ? he.profile.ageGroup10
                          : g === '11'
                            ? he.profile.ageGroup11
                            : g === '12'
                              ? he.profile.ageGroup12
                              : g === '13'
                                ? he.profile.ageGroup13
                                : he.profile.ageGroup14}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {error ? (
            <p className="field-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="chip-row" style={{ marginTop: 12 }}>
            <button type="button" className="button" onClick={() => setStep(2)} disabled={busy}>
              {he.profile.back}
            </button>
            <button
              type="button"
              className="button primary"
              disabled={busy}
              onClick={() => void save(name.trim() || he.profile.roleChild)}
            >
              {he.profile.saveProfile}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
