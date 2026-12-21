import { useEffect, useRef, useState } from 'react';
import Mascot from './Mascot';
import VideoPlayer from './VideoPlayer';
import { getVideo } from '../data/videos';
import { he } from '../i18n/he';
import { useStoreVersion } from '../hooks/useStoreVersion';
import {
  getAuthProfile,
  hasSeenTourLocal,
  markTourSeen,
} from '../auth/profile';

/**
 * §39 first-visit site tour panel: in-page (not a modal), above the
 * daily-practice card on the home page. Never autoplays — the visitor
 * presses play. Closing by any route (‎"לא עכשיו", X, Escape, or the
 * video ending) marks the visit as seen, locally and on the account
 * when signed in (§39.4).
 */
export default function SiteTourPanel({
  force = false,
  onClose,
}: {
  /** Show even when the seen flag is set (settings replay, §39.3). */
  force?: boolean;
  onClose?: () => void;
}) {
  useStoreVersion();
  const panelRef = useRef<HTMLElement | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [started, setStarted] = useState(false);

  const authProfile = getAuthProfile();
  const serverSeen = authProfile?.seenTour ?? false;
  const visible = !dismissed && (force || (!hasSeenTourLocal() && !serverSeen));

  const video = getVideo('site-tour');

  const close = () => {
    markTourSeen();
    setDismissed(true);
    onClose?.();
  };

  useEffect(() => {
    // §39.2 focus moves to the panel only when it appears on the home
    // page itself — not when a modal (sign-in/profile) is open, where
    // the modal owns focus. The panel is always in the page flow.
    if (!visible) return;
    if (document.querySelector('[role="dialog"]')) return;
    panelRef.current?.focus();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (!visible || !video) return null;

  return (
    <section
      ref={panelRef}
      tabIndex={-1}
      className="card site-tour-panel"
      aria-label={he.profile.tourWelcome}
    >
      <div className="site-tour-head">
        <Mascot className="site-tour-mascot" mood="happy" />
        <p className="site-tour-text">{he.profile.tourWelcome}</p>
        <button
          type="button"
          className="chip-button small-chip site-tour-close"
          aria-label={he.common.close}
          onClick={close}
        >
          ✕
        </button>
      </div>
      {started ? (
        <VideoPlayer video={video} onEnded={close} />
      ) : (
        <div className="chip-row site-tour-actions">
          <button
            type="button"
            className="button primary"
            onClick={() => setStarted(true)}
          >
            ▶️ {he.profile.tourStart}
          </button>
          <button type="button" className="button" onClick={close}>
            {he.profile.tourNotNow}
          </button>
        </div>
      )}
    </section>
  );
}
