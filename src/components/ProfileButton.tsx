import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Modal from './Modal';
import AuthModal from '../auth/AuthModal';
import ProfilePanel from '../auth/ProfilePanel';
import ProfileSetup from '../auth/ProfileSetup';
import { avatarById } from '../auth/avatars';
import { he } from '../i18n/he';
import { useStoreVersion } from '../hooks/useStoreVersion';
import {
  authProfileFromServer,
  getAuthProfile,
  setAuthProfile,
  syncSeenTourWithServer,
  syncSidebarName,
} from '../auth/profile';
import { fetchMe } from '../auth/providers/email';
import type { AuthProfile, ServerProfile } from '../auth/types';

type View = 'none' | 'auth' | 'setup' | 'panel';

/**
 * Profile circle in the header (§23): a silhouette with a question mark
 * when signed out; the chosen picture/avatar when signed in, with the
 * profile initial as the last-resort fallback (never a broken image).
 */
export default function ProfileButton() {
  useStoreVersion();
  const location = useLocation();
  const profile = getAuthProfile();
  const [view, setView] = useState<View>('none');
  const [ministryError, setMinistryError] = useState(false);

  // Close any open auth/setup/panel modal when the page changes.
  useEffect(() => {
    setView('none');
  }, [location.pathname]);

  // §28.2: return from the Ministry login (?ministry=ok|error). On
  // success fetch the session profile (first-time users land in
  // setup); on failure reopen the sign-in modal with the retry text.
  const locationSearch = location.search;
  const locationPathname = location.pathname;
  useEffect(() => {
    const params = new URLSearchParams(locationSearch);
    const result = params.get('ministry');
    if (result !== 'ok' && result !== 'error') return;
    params.delete('ministry');
    const query = params.toString();
    const hashPath = `${locationPathname}${query ? `?${query}` : ''}`;
    window.history.replaceState({}, '', `${window.location.pathname}#${hashPath}`);
    if (result === 'error') {
      setMinistryError(true);
      setView('auth');
      return;
    }
    void fetchMe()
      .then(({ profile }) => handleSignedIn(profile))
      .catch(() => setView('auth'));
    // handleSignedIn is stable enough for this one-shot return handling.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationSearch, locationPathname]);
  const [imgError, setImgError] = useState(false);

  const imageSrc = profile
    ? profile.pictureDataUrl ?? avatarById(profile.avatarId).src
    : null;

  useEffect(() => {
    setImgError(false);
  }, [imageSrc]);

  const handleSignedIn = (serverProfile: ServerProfile) => {
    const authProfile = authProfileFromServer(serverProfile);
    setAuthProfile(authProfile);
    syncSidebarName(authProfile);
    // §39.4: tour-seen follows the account across devices.
    syncSeenTourWithServer(!!serverProfile.profile.seenTour);
    setView(authProfile.setupComplete ? 'panel' : 'setup');
  };

  const handleSetupDone = (nextProfile: AuthProfile) => {
    setAuthProfile(nextProfile);
    syncSidebarName(nextProfile);
    setView('panel');
  };

  return (
    <>
      <button
        type="button"
        className="profile-circle"
        aria-label={he.profile.aria}
        onClick={() =>
          setView(profile ? (profile.setupComplete ? 'panel' : 'setup') : 'auth')
        }
      >
        {!profile ? (
          <svg viewBox="0 0 48 48" className="profile-silhouette" aria-hidden="true">
            <circle cx="24" cy="24" r="11" fill="#fff" opacity="0.95" />
            <path
              d="M8 42c2.5-8 8.5-12 16-12s13.5 4 16 12"
              fill="#fff"
              opacity="0.95"
            />
            <g className="profile-question-mark">
              <path
                d="M19.5 17.5c.8-2.4 2.6-3.8 4.7-3.8 2.6 0 4.5 1.8 4.5 4.1 0 3.4-3.9 3.9-3.9 6.7"
                fill="none"
                stroke="#5b4bdb"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <circle cx="24.8" cy="30.5" r="2.1" fill="#5b4bdb" />
            </g>
          </svg>
        ) : imageSrc && !imgError ? (
          <img
            src={imageSrc}
            alt=""
            className="profile-circle-img"
            onError={() => {
              if (profile.pictureDataUrl) {
                // Fall back to the chosen avatar before giving up.
                setAuthProfile({ ...profile, pictureDataUrl: null });
              } else {
                setImgError(true);
              }
            }}
          />
        ) : (
          <span className="profile-circle-initial" aria-hidden="true">
            {(profile.name.trim().charAt(0) || 'י').toUpperCase()}
          </span>
        )}
      </button>

      <AuthModal
        open={view === 'auth'}
        onClose={() => {
          setView('none');
          setMinistryError(false);
        }}
        onSignedIn={handleSignedIn}
        initialError={ministryError ? he.profile.ministryFailed : null}
      />

      <Modal
        open={view === 'setup'}
        title={he.profile.setupTitle}
        onClose={() => setView('none')}
      >
        <ProfileSetup
          onDone={(nextProfile) => {
            handleSetupDone(nextProfile);
          }}
        />
      </Modal>

      <ProfilePanel
        open={view === 'panel'}
        onClose={() => setView('none')}
        onSignedOut={() => setView('none')}
      />
    </>
  );
}
