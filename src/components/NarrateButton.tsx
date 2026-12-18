import { useEffect, useRef, useState } from 'react';
import { he } from '../i18n/he';
import { getNarrationEnabled, getSpeechRate } from '../lib/storage';
import { hebrewNarrator } from '../utils/hebrewNarrator';
import { useStoreVersion } from '../hooks/useStoreVersion';

interface NarrateButtonProps {
  /** Exact text to speak (already Hebrew-normalised for TTS). */
  text: string;
  label: string;
  className?: string;
}

/**
 * Explicit read-aloud button. Clicking speaks synchronously in the same
 * tick; clicking again stops. Without a Hebrew voice it shows the
 * friendly Hebrew fallback notice and never blocks the UI.
 */
export default function NarrateButton({ text, label, className }: NarrateButtonProps) {
  useStoreVersion();
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const [showNotice, setShowNotice] = useState(false);
  const myIdRef = useRef<number | null>(null);
  // §40.4: the settings narration toggle is the only control — when it
  // is OFF the button is hidden entirely (not merely disabled), and
  // any ongoing speech stops.
  const narrationEnabled = getNarrationEnabled();
  useEffect(() => {
    if (!narrationEnabled && speakingId !== null) {
      hebrewNarrator.stop();
      myIdRef.current = null;
      setSpeakingId(null);
    }
  }, [narrationEnabled, speakingId]);
  if (!narrationEnabled) return null;

  useEffect(() => {
    return hebrewNarrator.subscribeSpeaking((id) => {
      if (id === null || id !== myIdRef.current) {
        setSpeakingId(null);
        if (id === null) myIdRef.current = null;
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      hebrewNarrator.stop();
    };
  }, []);

  const isSpeaking = speakingId !== null;

  const handleClick = () => {
    if (isSpeaking) {
      hebrewNarrator.stop();
      myIdRef.current = null;
      setSpeakingId(null);
      return;
    }
    setShowNotice(false);
    const id = hebrewNarrator.speak(text, {
      rate: getSpeechRate(),
      onEnd: () => {
        myIdRef.current = null;
        setSpeakingId(null);
      },
      onError: () => {
        myIdRef.current = null;
        setSpeakingId(null);
        setShowNotice(true);
      },
    });
    if (id === null) {
      setShowNotice(true);
      return;
    }
    myIdRef.current = id;
    setSpeakingId(id);
  };

  return (
    <span className="narrate-control">
      <button
        type="button"
        className={className ?? 'chip-button'}
        aria-pressed={isSpeaking}
        onClick={handleClick}
      >
        {isSpeaking ? `⏹ ${he.narration.stop}` : `🔊 ${label}`}
      </button>
      {showNotice ? (
        <span className="narrate-notice" role="status">
          {he.narration.notSupported}
        </span>
      ) : null}
    </span>
  );
}
