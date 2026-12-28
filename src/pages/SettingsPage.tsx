import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Mascot from '../components/Mascot';
import Modal from '../components/Modal';
import SiteTourPanel from '../components/SiteTourPanel';
import { useStoreVersion } from '../hooks/useStoreVersion';
import {
  LANGUAGES,
  format,
  getCurrentLanguageCode,
  getLanguageMeta,
  he,
  setInterfaceLanguage,
} from '../i18n/he';
import {
  getCaptionsEnabled,
  getGameFastFeedback,
  getName,
  getSiteTrack,
  setSiteTrack,
  getStoredLanguage,
  getNarrationEnabled,
  getReducedMotionForced,
  getSettingsVolume,
  getSoundEnabled,
  getSpeechRateSetting,
  resetProgress,
  setCaptionsEnabled,
  setGameFastFeedback,
  setName,
  setNarrationEnabled,
  setReducedMotionForced,
  setSettingsVolume,
  setSoundEnabled,
  setSpeechRateSetting,
} from '../lib/storage';
import type { SpeechRateSetting } from '../lib/storage';

function ToggleRow({
  id,
  label,
  checked,
  saved,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  saved: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="settings-row">
      <button
        type="button"
        id={id}
        role="switch"
        aria-checked={checked}
        className={checked ? 'settings-switch on' : 'settings-switch'}
        onClick={() => onChange(!checked)}
      >
        <span className="settings-switch-knob" aria-hidden="true" />
        <span className="settings-switch-label">{label}</span>
        <span className="settings-switch-state" aria-hidden="true">
          {checked ? he.narration.on : he.narration.off}
        </span>
      </button>
      {saved ? (
        <span className="settings-saved" role="status">
          ✓ {he.settings.saved}
        </span>
      ) : null}
    </div>
  );
}

export default function SettingsPage() {
  useStoreVersion();
  const currentCode = getCurrentLanguageCode();
  const currentMeta = getLanguageMeta(currentCode);
  // First-visit suggestion from the browser language (never auto-applied).
  const [suggestion, setSuggestion] = useState<string | null>(() => {
    try {
      if (getStoredLanguage()) return null;
      const browserLang = navigator.language?.split('-')[0] ?? '';
      if (
        browserLang &&
        browserLang !== 'he' &&
        LANGUAGES.some((lang) => lang.code === browserLang)
      ) {
        return browserLang;
      }
    } catch {
      /* no navigator: no suggestion */
    }
    return null;
  });
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const savedTimer = useRef<number | null>(null);
  const [nameDraft, setNameDraft] = useState(() => getName());
  const [resetOpen, setResetOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [includeSettings, setIncludeSettings] = useState(false);
  const [includeName, setIncludeName] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const markSaved = (keyName: string) => {
    setSavedKey(keyName);
    if (savedTimer.current !== null) window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSavedKey(null), 1000);
  };

  const volume = getSettingsVolume();
  const speechRate = getSpeechRateSetting();

  const rateOptions: { value: SpeechRateSetting; label: string }[] = [
    { value: 'slow', label: he.settings.rateSlow },
    { value: 'normal', label: he.settings.rateNormal },
    { value: 'fast', label: he.settings.rateFast },
  ];

  return (
    <div>
      <div className="videos-head">
        <Mascot className="videos-head-mascot" mood="explaining" />
        <div>
          <h1 className="page-title">{he.settings.title}</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            {he.settings.intro}
          </p>
        </div>
      </div>

      {tourOpen ? (
        <SiteTourPanel force onClose={() => setTourOpen(false)} />
      ) : null}

      {/* §55.3: the current view; the home box is the only switch from home. */}
      <section className="card settings-section" aria-labelledby="settings-view-title">
        <h2 id="settings-view-title">{he.home.settingsViewTitle}</h2>
        <p>
          {getSiteTrack() === 'lev'
            ? he.home.settingsViewGifted
            : he.home.settingsViewKarni}
        </p>
        <div className="settings-row">
          <button
            type="button"
            className={getSiteTrack() === 'general' ? 'button small primary' : 'button small'}
            aria-pressed={getSiteTrack() === 'general'}
            onClick={() => {
              setSiteTrack('general');
              markSaved('view');
            }}
          >
            {he.home.settingsViewKarni}
          </button>
          <button
            type="button"
            className={getSiteTrack() === 'lev' ? 'button small primary' : 'button small'}
            aria-pressed={getSiteTrack() === 'lev'}
            onClick={() => {
              setSiteTrack('lev');
              markSaved('view');
            }}
          >
            {he.home.settingsViewGifted}
          </button>
          {savedKey === 'view' ? (
            <span className="settings-saved" role="status">
              ✓ {he.settings.saved}
            </span>
          ) : null}
        </div>
      </section>

      <section className="card settings-section" aria-labelledby="settings-audio-title">
        <h2 id="settings-audio-title">{he.settings.audioTitle}</h2>
        <div className="settings-row">
          <button
            type="button"
            className="button small"
            onClick={() => setTourOpen(true)}
          >
            🗺️ {he.profile.tourShowAgain}
          </button>
        </div>
        <ToggleRow
          id="setting-narration"
          label={he.settings.narration}
          checked={getNarrationEnabled()}
          saved={savedKey === 'narration'}
          onChange={(next) => {
            setNarrationEnabled(next);
            markSaved('narration');
          }}
        />
        <ToggleRow
          id="setting-sound"
          label={he.settings.sound}
          checked={getSoundEnabled()}
          saved={savedKey === 'sound'}
          onChange={(next) => {
            setSoundEnabled(next);
            markSaved('sound');
          }}
        />
        <div className="settings-row">
          <span id="setting-rate-label" className="settings-row-label">
            {he.settings.speechRate}
          </span>
          <div className="chip-row" role="group" aria-labelledby="setting-rate-label">
            {rateOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={
                  speechRate === option.value
                    ? 'chip-button active small-chip'
                    : 'chip-button small-chip'
                }
                aria-pressed={speechRate === option.value}
                onClick={() => {
                  setSpeechRateSetting(option.value);
                  markSaved('rate');
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          {savedKey === 'rate' ? (
            <span className="settings-saved" role="status">
              ✓ {he.settings.saved}
            </span>
          ) : null}
        </div>
        <div className="settings-row">
          <label htmlFor="setting-volume" className="settings-row-label">
            {he.settings.volume}
          </label>
          <input
            id="setting-volume"
            type="range"
            min={0}
            max={100}
            step={1}
            value={volume}
            onChange={(e) => {
              setSettingsVolume(Number(e.target.value));
              markSaved('volume');
            }}
          />
          <span className="settings-volume-value" aria-hidden="true">
            {volume}%
          </span>
          {savedKey === 'volume' ? (
            <span className="settings-saved" role="status">
              ✓ {he.settings.saved}
            </span>
          ) : null}
        </div>
        <ToggleRow
          id="setting-fast-feedback"
          label={he.games.fastFeedback}
          checked={getGameFastFeedback()}
          saved={savedKey === 'fastFeedback'}
          onChange={(next) => {
            setGameFastFeedback(next);
            markSaved('fastFeedback');
          }}
        />
      </section>

      <section className="card settings-section" aria-labelledby="settings-child-title">
        <h2 id="settings-child-title">{he.settings.childTitle}</h2>
        <div className="settings-row">
          <label htmlFor="setting-language" className="settings-row-label">
            {he.settings.language}
          </label>
          <select
            id="setting-language"
            value={currentCode}
            onChange={(e) => {
              setInterfaceLanguage(e.target.value);
              setSuggestion(null);
              markSaved('language');
            }}
          >
            {LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
          {savedKey === 'language' ? (
            <span className="settings-saved" role="status">
              ✓ {he.settings.saved}
            </span>
          ) : null}
        </div>
        {currentCode !== 'he' && !currentMeta.reviewed ? (
          <p className="settings-row-note">{he.settings.languageNote}</p>
        ) : null}
        {suggestion ? (
          <p className="settings-row-note">
            {format(he.settings.languageSuggestion, {
              name: getLanguageMeta(suggestion).name,
            })}{' '}
            <button
              type="button"
              className="chip-button small-chip"
              onClick={() => {
                setInterfaceLanguage(suggestion);
                setSuggestion(null);
                markSaved('language');
              }}
            >
              {getLanguageMeta(suggestion).name}
            </button>
          </p>
        ) : null}
        <div className="settings-row">
          <label htmlFor="setting-child-name" className="settings-row-label">
            {he.settings.childName}
          </label>
          <input
            id="setting-child-name"
            type="text"
            value={nameDraft}
            placeholder={he.sidebar.namePlaceholder}
            onChange={(e) => {
              setNameDraft(e.target.value);
              setName(e.target.value);
              markSaved('name');
            }}
          />
          {savedKey === 'name' ? (
            <span className="settings-saved" role="status">
              ✓ {he.settings.saved}
            </span>
          ) : null}
        </div>
        <ToggleRow
          id="setting-captions"
          label={he.settings.captions}
          checked={getCaptionsEnabled()}
          saved={savedKey === 'captions'}
          onChange={(next) => {
            setCaptionsEnabled(next);
            markSaved('captions');
          }}
        />
        <ToggleRow
          id="setting-reduced-motion"
          label={he.settings.reducedMotion}
          checked={getReducedMotionForced()}
          saved={savedKey === 'reducedMotion'}
          onChange={(next) => {
            setReducedMotionForced(next);
            markSaved('reducedMotion');
          }}
        />
      </section>

      <section className="card settings-section" aria-labelledby="settings-data-title">
        <h2 id="settings-data-title">{he.settings.dataTitle}</h2>
        <button
          type="button"
          className="button settings-reset-btn"
          onClick={() => {
            setIncludeSettings(false);
            setIncludeName(false);
            setResetOpen(true);
          }}
        >
          🗑️ {he.settings.reset}
        </button>
        <p>{he.settings.resetNote}</p>
        {resetDone ? (
          <p className="reset-done" role="status">
            ✓ {he.settings.resetDone}
          </p>
        ) : null}
      </section>

      <section className="card settings-section" aria-labelledby="settings-about-title">
        <h2 id="settings-about-title">{he.settings.aboutTitle}</h2>
        <p>{he.settings.version}</p>
        <p>
          <Link to="/parents">← {he.settings.parentsLink}</Link>
        </p>
      </section>

      <Modal
        open={resetOpen}
        title={he.settings.resetTitle}
        onClose={() => setResetOpen(false)}
        footer={
          <>
            <button type="button" className="button" onClick={() => setResetOpen(false)}>
              {he.common.cancel}
            </button>
            <button
              type="button"
              className="button danger"
              onClick={() => {
                resetProgress({ includeSettings, includeName });
                setResetOpen(false);
                setResetDone(true);
                if (includeName) setNameDraft('');
                window.setTimeout(() => setResetDone(false), 4000);
              }}
            >
              {he.settings.resetConfirm}
            </button>
          </>
        }
      >
        <p>{he.settings.resetBody}</p>
        <label className="settings-check">
          <input
            type="checkbox"
            checked={includeSettings}
            onChange={(e) => setIncludeSettings(e.target.checked)}
          />
          {he.settings.resetIncludeSettings}
        </label>
        <label className="settings-check">
          <input
            type="checkbox"
            checked={includeName}
            onChange={(e) => setIncludeName(e.target.checked)}
          />
          {he.settings.resetIncludeName}
        </label>
      </Modal>
    </div>
  );
}
