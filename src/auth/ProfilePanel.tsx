import { useEffect, useState } from 'react';
import Modal from '../components/Modal';
import { he } from '../i18n/he';
import { getSummary } from '../lib/storage';
import AvatarPicker from './AvatarPicker';
import { AGE_GROUPS } from '../config/ages';
import { avatarById } from './avatars';
import { authErrorText } from './errors';
import {
  changePassword,
  deleteAccount,
  fetchDevices,
  setTwoFactorEnabled,
  signOut,
  signOutAllDevices,
  updateServerProfile,
} from './providers/email';
import {
  deleteLocalProfileData,
  getAuthProfile,
  setAuthProfile,
  syncSidebarName,
  validateProfileName,
} from './profile';
import {
  confirmProgressImport,
  consumeConflictNotice,
  shouldOfferImport,
} from './progressSync';
import type { AuthProfile, DeviceInfo, ProfileRole } from './types';

interface ProfilePanelProps {
  open: boolean;
  onClose: () => void;
  onSignedOut: () => void;
}

/**
 * Signed-in profile panel (§23.7): picture/name/role editing, account
 * facts, progress summary, password change, sign-out and deletion.
 * Never shows a password field for the stored account — only the
 * change-password form asks for the current/new passwords.
 */
export default function ProfilePanel({ open, onClose, onSignedOut }: ProfilePanelProps) {
  const [profile, setProfile] = useState<AuthProfile | null>(() => getAuthProfile());
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [editingPicture, setEditingPicture] = useState(false);
  const [draftAvatarId, setDraftAvatarId] = useState<string | null>(null);
  const [draftPicture, setDraftPicture] = useState<string | null>(null);
  const [editingRole, setEditingRole] = useState(false);
  const [draftRole, setDraftRole] = useState<ProfileRole>('child');
  const [draftAgeGroup, setDraftAgeGroup] = useState<string>('7-8');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importDone, setImportDone] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabledState] = useState(false);
  const [devices, setDevices] = useState<DeviceInfo[]>([]);

  useEffect(() => {
    if (open) {
      const current = getAuthProfile();
      setProfile(current);
      setTwoFactorEnabledState(current?.twoFactorEnabled ?? false);
      setShowImport(shouldOfferImport());
      setConflict(consumeConflictNotice());
      setMessage(null);
      setError(null);
      if (current?.provider === 'email') {
        void fetchDevices()
          .then(({ devices: list }) => setDevices(list))
          .catch(() => setDevices([]));
      }
    }
  }, [open]);

  if (!profile) return null;

  const summary = getSummary();
  const memberSince = new Intl.DateTimeFormat('he-IL', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).format(new Date(profile.createdAt));
  const avatar = avatarById(profile.avatarId);

  const applyServerProfile = (serverProfile: typeof profile) => {
    setProfile(serverProfile);
    setAuthProfile(serverProfile);
    syncSidebarName(serverProfile);
  };

  const saveName = async () => {
    if (!validateProfileName(nameDraft)) {
      setNameError(he.profile.nameInvalid);
      return;
    }
    setNameError(null);
    try {
      const result = await updateServerProfile({ name: nameDraft.trim() });
      applyServerProfile({
        ...profile,
        name: result.profile.profile.name ?? nameDraft.trim(),
      });
      setEditingName(false);
    } catch (err) {
      setError(authErrorText(err));
    }
  };

  const savePicture = async () => {
    try {
      const result = await updateServerProfile({
        avatarId: draftPicture ? null : draftAvatarId,
        pictureDataUrl: draftPicture,
      });
      applyServerProfile({
        ...profile,
        avatarId: result.profile.profile.avatarId,
        pictureDataUrl: result.profile.profile.pictureDataUrl,
      });
      setEditingPicture(false);
    } catch (err) {
      setError(authErrorText(err));
    }
  };

  const saveRole = async () => {
    try {
      const result = await updateServerProfile({
        role: draftRole,
        ageGroup: draftRole === 'child' ? draftAgeGroup : null,
      });
      applyServerProfile({
        ...profile,
        role: result.profile.profile.role,
        ageGroup: result.profile.profile.ageGroup,
      });
      setEditingRole(false);
    } catch (err) {
      setError(authErrorText(err));
    }
  };

  const handleToggleTwoFactor = async () => {
    if (!profile) return;
    const next = !twoFactorEnabled;
    try {
      const result = await setTwoFactorEnabled(next);
      setTwoFactorEnabledState(result.twoFactorEnabled);
      const updated = { ...profile, twoFactorEnabled: result.twoFactorEnabled };
      setProfile(updated);
      setAuthProfile(updated);
    } catch (err) {
      setError(authErrorText(err));
    }
  };

  const handleSignOutAll = async () => {
    try {
      await signOutAllDevices();
    } catch {
      /* server down: local sign-out still completes */
    }
    setAuthProfile(null);
    onSignedOut();
    onClose();
  };

  const deviceTypeLabel = (type: DeviceInfo['type']): string =>
    type === 'mobile'
      ? he.profile.deviceMobile
      : type === 'tablet'
        ? he.profile.deviceTablet
        : he.profile.deviceDesktop;

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      /* server down: local sign-out still completes */
    }
    setAuthProfile(null);
    onSignedOut();
    onClose();
  };

  const handleDelete = async () => {
    try {
      await deleteAccount();
    } catch (err) {
      setError(authErrorText(err));
      setDeleteOpen(false);
      return;
    }
    deleteLocalProfileData();
    setDeleteOpen(false);
    onSignedOut();
    onClose();
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (newPassword.length < 8) {
      setError(he.profile.passwordTooShort);
      return;
    }
    try {
      await changePassword(currentPassword, newPassword);
      setMessage(he.profile.passwordChanged);
      setCurrentPassword('');
      setNewPassword('');
      setShowChangePassword(false);
    } catch (err) {
      setError(authErrorText(err));
    }
  };

  return (
    <>
      <Modal open={open} title={profile.name || he.profile.aria} onClose={onClose}>
        <div className="profile-panel">
          {conflict ? (
            <p className="field-hint" role="status">
              ℹ️ {he.profile.conflictNotice}
            </p>
          ) : null}
          {showImport ? (
            <div className="profile-import-box" role="group" aria-label={he.profile.importPrompt}>
              <p>
                <strong>{he.profile.importPrompt}</strong>
              </p>
              <div className="chip-row">
                <button
                  type="button"
                  className="button primary small"
                  onClick={() => {
                    void confirmProgressImport(true).then(() => {
                      setShowImport(false);
                      setImportDone(true);
                    });
                  }}
                >
                  {he.profile.importYes}
                </button>
                <button
                  type="button"
                  className="button small"
                  onClick={() => {
                    void confirmProgressImport(false).then(() => setShowImport(false));
                  }}
                >
                  {he.profile.importNo}
                </button>
              </div>
            </div>
          ) : null}
          {importDone ? <p role="status">✓ {he.profile.importDone}</p> : null}

          <div className="profile-head">
            {profile.pictureDataUrl ? (
              <img src={profile.pictureDataUrl} alt="" className="profile-avatar-img" width={72} height={72} />
            ) : (
              <img src={avatar.src} alt="" className="profile-avatar-img" width={72} height={72} />
            )}
            <div>
              {editingName ? (
                <div>
                  <label htmlFor="profile-panel-name" className="field-label">
                    {he.profile.name}
                  </label>
                  <input
                    id="profile-panel-name"
                    type="text"
                    value={nameDraft}
                    maxLength={20}
                    onChange={(e) => setNameDraft(e.target.value)}
                  />
                  {nameError ? (
                    <p className="field-error" role="alert">{nameError}</p>
                  ) : null}
                  <div className="chip-row" style={{ marginTop: 8 }}>
                    <button type="button" className="button small primary" onClick={() => void saveName()}>
                      {he.profile.save}
                    </button>
                    <button type="button" className="button small" onClick={() => setEditingName(false)}>
                      {he.common.cancel}
                    </button>
                  </div>
                </div>
              ) : (
                <p className="profile-name-line">
                  <strong>{profile.name}</strong>{' '}
                  <button
                    type="button"
                    className="chip-button small-chip"
                    onClick={() => {
                      setNameDraft(profile.name);
                      setEditingName(true);
                    }}
                  >
                    {he.profile.edit}
                  </button>
                </p>
              )}
              <button
                type="button"
                className="chip-button small-chip"
                onClick={() => {
                  setDraftAvatarId(profile.avatarId ?? 'bear-01');
                  setDraftPicture(profile.pictureDataUrl);
                  setEditingPicture((v) => !v);
                }}
              >
                🖼️ {he.profile.picture} · {he.profile.edit}
              </button>
            </div>
          </div>

          {editingPicture ? (
            <div>
              <AvatarPicker
                avatarId={draftAvatarId}
                pictureDataUrl={draftPicture}
                onAvatarChange={setDraftAvatarId}
                onPictureChange={setDraftPicture}
              />
              <div className="chip-row" style={{ marginTop: 8 }}>
                <button type="button" className="button small primary" onClick={() => void savePicture()}>
                  {he.profile.save}
                </button>
                <button type="button" className="button small" onClick={() => setEditingPicture(false)}>
                  {he.common.cancel}
                </button>
              </div>
            </div>
          ) : null}

          <dl className="profile-facts">
            <div>
              <dt>{he.profile.role}</dt>
              <dd>
                {editingRole ? (
                  <span>
                    <select
                      aria-label={he.profile.role}
                      value={draftRole}
                      onChange={(e) => setDraftRole(e.target.value as ProfileRole)}
                    >
                      <option value="child">{he.profile.roleChild}</option>
                      <option value="parent">{he.profile.roleParent}</option>
                    </select>{' '}
                    {draftRole === 'child' ? (
                      <select
                        aria-label={he.profile.ageGroup}
                        value={draftAgeGroup}
                        onChange={(e) => setDraftAgeGroup(e.target.value)}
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
                    ) : null}{' '}
                    <button type="button" className="chip-button small-chip" onClick={() => void saveRole()}>
                      {he.profile.save}
                    </button>
                  </span>
                ) : (
                  <>
                    {profile.role === 'parent'
                      ? he.profile.roleParent
                      : profile.role === 'child'
                        ? he.profile.roleChild
                        : '—'}{' '}
                    <button
                      type="button"
                      className="chip-button small-chip"
                      onClick={() => {
                        setDraftRole(profile.role ?? 'child');
                        setDraftAgeGroup(profile.ageGroup ?? '7-8');
                        setEditingRole(true);
                      }}
                    >
                      {he.profile.edit}
                    </button>
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt>{he.profile.email}</dt>
              <dd>{profile.provider === 'ministry' ? he.profile.ministryProvider : (profile.email ?? '—')}</dd>
            </div>
            <div>
              <dt>{he.profile.memberSince}</dt>
              <dd>{memberSince}</dd>
            </div>
          </dl>

          <h3 style={{ marginBottom: 6 }}>{he.profile.progressTitle}</h3>
          <ul className="profile-progress">
            <li>
              {he.home.sheetsDone}: <strong>{summary.sheetsDone}</strong>
            </li>
            <li>
              {he.home.bestExam}: <strong>{summary.bestExam ?? he.home.noScore}</strong>
            </li>
            <li>
              {he.home.gamesPlayed}: <strong>{summary.gamesPlayed}</strong>
            </li>
            <li>
              {he.home.videosWatched}: <strong>{summary.videosWatched}</strong>
            </li>
          </ul>

          {profile.provider === 'email' ? (
            <>
              <h3 style={{ marginTop: 16, marginBottom: 6 }}>{he.profile.twoFactor}</h3>
              <p className="field-hint">{he.profile.twoFactorNote}</p>
              <div className="chip-row">
                <button
                  type="button"
                  className="button small"
                  aria-pressed={twoFactorEnabled}
                  onClick={() => void handleToggleTwoFactor()}
                >
                  {he.profile.twoFactor}:{' '}
                  {twoFactorEnabled ? he.profile.twoFactorOn : he.profile.twoFactorOff}
                </button>
              </div>

              <h3 style={{ marginTop: 16, marginBottom: 6 }}>{he.profile.devicesTitle}</h3>
              <ul className="profile-devices">
                {devices.map((device, index) => (
                  <li key={`${device.createdAt}-${index}`}>
                    {deviceTypeLabel(device.type)} · {he.profile.lastSignIn}{' '}
                    {new Intl.DateTimeFormat('he-IL', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    }).format(new Date(device.lastSeenAt))}
                    {device.current ? ` · ${he.profile.deviceCurrent}` : ''}
                  </li>
                ))}
              </ul>
              <div className="chip-row" style={{ marginTop: 8 }}>
                <button type="button" className="button small" onClick={() => void handleSignOutAll()}>
                  {he.profile.signOutAllDevices}
                </button>
              </div>
            </>
          ) : null}

          {profile.provider === 'email' ? (
            showChangePassword ? (
              <form onSubmit={(e) => void handleChangePassword(e)} style={{ marginTop: 12 }}>
                <label htmlFor="change-current" className="field-label">{he.profile.currentPassword}</label>
                <input
                  id="change-current"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <label htmlFor="change-new" className="field-label">{he.profile.newPassword}</label>
                <input
                  id="change-new"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <div className="chip-row" style={{ marginTop: 8 }}>
                  <button type="submit" className="button small primary">
                    {he.profile.changePassword}
                  </button>
                  <button type="button" className="button small" onClick={() => setShowChangePassword(false)}>
                    {he.common.cancel}
                  </button>
                </div>
              </form>
            ) : (
              <div className="chip-row" style={{ marginTop: 12 }}>
                <button type="button" className="button small" onClick={() => setShowChangePassword(true)}>
                  🔑 {he.profile.changePassword}
                </button>
              </div>
            )
          ) : null}

          {message ? <p role="status">✓ {message}</p> : null}
          {error ? (
            <p className="field-error" role="alert">{error}</p>
          ) : null}

          <div className="chip-row" style={{ marginTop: 16 }}>
            <button type="button" className="button" onClick={() => void handleSignOut()}>
              {he.profile.signOut}
            </button>
            <button
              type="button"
              className="button settings-reset-btn"
              onClick={() => setDeleteOpen(true)}
            >
              🗑️ {he.profile.deleteAccount}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        title={he.profile.deleteTitle}
        onClose={() => setDeleteOpen(false)}
        footer={
          <>
            <button type="button" className="button" onClick={() => setDeleteOpen(false)}>
              {he.common.cancel}
            </button>
            <button type="button" className="button danger" onClick={() => void handleDelete()}>
              {he.profile.deleteConfirm}
            </button>
          </>
        }
      >
        <p>{he.profile.deleteBody}</p>
      </Modal>
    </>
  );
}
