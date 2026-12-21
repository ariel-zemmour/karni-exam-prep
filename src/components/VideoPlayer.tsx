import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getNarrationFile } from '../data/narrationManifest';
import type { VideoEntry } from '../data/videos';
import { he } from '../i18n/he';
import { formatClock } from '../lib/scoring';
import {
  getCaptionsEnabled,
  getNarrationEnabled,
  getReducedMotionForced,
  getSettingsVolume,
  getSpeechRateSetting,
  setSettingsVolume,
} from '../lib/storage';
import {
  advanceTime,
  buildTimelineWithDurations,
  clampTime,
  resumeTimeAfterSegment,
  seekBy,
  segmentAtTime,
} from '../lib/videoTimeline';
import {
  hebrewNarrator,
  resolveNarrationMode,
  useHasHebrewVoice,
} from '../utils/hebrewNarrator';
import Mascot from './Mascot';
import MathText from './MathText';
import VideoScenes from './VideoScenes';
import { useStoreVersion } from '../hooks/useStoreVersion';

const SPEEDS = [
  { value: 0.75, labelKey: 'speedSlow' as const },
  { value: 1, labelKey: 'speedNormal' as const },
  { value: 1.25, labelKey: 'speedFast' as const },
  { value: 1.5, labelKey: 'speedVeryFast' as const },
];

interface PlayerCallbacks {
  onPositionChange?: (seconds: number) => void;
  onEnded?: () => void;
}

function cancelSpeech(): void {
  hebrewNarrator.stop();
}

function BuiltinPlayer({
  video,
  initialTime,
  onPositionChange,
  onEnded,
}: {
  video: VideoEntry;
  initialTime?: number;
} & PlayerCallbacks) {
  const presenter = video.format === 'presenter';
  // Scenes carrying a prerecorded narration file take the file's real
  // duration so the timeline matches the spoken length.
  const effectiveScenes = useMemo(
    () =>
      video.scenes.map((scene) => {
        const file = presenter ? getNarrationFile(video.id, scene.id) : null;
        return file && file.duration > 0 ? { ...scene, duration: file.duration } : scene;
      }),
    [video.scenes, video.id, presenter],
  );
  const timeline = useMemo(() => buildTimelineWithDurations(effectiveScenes), [effectiveScenes]);
  const total = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;

  const [time, setTimeState] = useState(() => clampTime(initialTime ?? 0, total));
  const [playing, setPlaying] = useState(false);
  // Default speed comes from the settings store (§21); the player's own
  // speed control still overrides it per video without writing back.
  const [speed, setSpeed] = useState<number>(() => {
    const setting = getSpeechRateSetting();
    return setting === 'slow' ? 0.75 : setting === 'fast' ? 1.25 : 1;
  });
  const [captionsOn, setCaptionsOn] = useState<boolean>(() => getCaptionsEnabled());
  // §40: the settings narration toggle is the ONLY narration control.
  // Derived live from storage (re-rendered on any settings change via
  // useStoreVersion), never a player-local switch.
  useStoreVersion();
  const narrationOn = getNarrationEnabled();
  const volume = getSettingsVolume() / 100;
  const [narrationRun, setNarrationRun] = useState(0);
  const [reducedMotion] = useState<boolean>(() => {
    try {
      return (
        getReducedMotionForced() ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      );
    } catch {
      return getReducedMotionForced();
    }
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const timeRef = useRef(time);
  const speedRef = useRef(speed);
  const presenterRef = useRef(presenter);
  presenterRef.current = presenter;
  const lastSavedRef = useRef(-1);
  const narrationModeRef = useRef<'file' | 'tts' | 'timer'>('timer');
  const endedRef = useRef(false);
  const onPositionRef = useRef(onPositionChange);
  const onEndedRef = useRef(onEnded);
  const hasHebrewVoice = useHasHebrewVoice();

  onPositionRef.current = onPositionChange;
  onEndedRef.current = onEnded;
  speedRef.current = speed;

  const setTime = useCallback(
    (next: number) => {
      const clamped = clampTime(next, total);
      timeRef.current = clamped;
      setTimeState(clamped);
      if (clamped < total) endedRef.current = false;
      const whole = Math.floor(clamped);
      if (whole !== lastSavedRef.current) {
        lastSavedRef.current = whole;
        onPositionRef.current?.(clamped);
      }
    },
    [total],
  );

  const currentSegment = segmentAtTime(timeline, time);
  const localTime = currentSegment ? time - currentSegment.start : 0;
  const ended = total > 0 && time >= total && !playing;

  // Playback clock (single requestAnimationFrame loop).
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let lastTs: number | null = null;
    const loop = (ts: number) => {
      if (lastTs === null) {
        lastTs = ts;
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const delta = (ts - lastTs) / 1000;
      lastTs = ts;
      // Presenter + device voice: the next scene starts only when the
      // narration of the current scene ends, so the clock waits while
      // the bear is still speaking.
      if (presenterRef.current && narrationModeRef.current === 'tts' && hebrewNarrator.isSpeaking()) {
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const next = advanceTime(timeRef.current, delta, speedRef.current, total);
      setTime(next);
      if (next >= total) {
        setPlaying(false);
        cancelSpeech();
        try {
          audioRef.current?.pause();
        } catch {
          /* ignore */
        }
        if (!endedRef.current) {
          endedRef.current = true;
          onEndedRef.current?.();
        }
        return;
      }
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [playing, total, setTime]);

  // ---- presenter narration (file → device voice → reading pace) ----
  const currentScene = currentSegment ? effectiveScenes[currentSegment.index] : undefined;
  const narrationText = currentScene?.narration ?? currentSegment?.caption ?? '';
  const currentFile = presenter && currentScene ? getNarrationFile(video.id, currentScene.id) : null;
  const narrationMode = resolveNarrationMode({
    hasMp3: currentFile !== null,
    hasVoice: hasHebrewVoice,
    narrationOn,
    muted: false,
  });
  narrationModeRef.current = narrationMode;
  const isThinkPause = presenter && currentScene?.kind === 'thinkPause';
  const bearTalking =
    narrationOn && narrationMode !== 'timer' && (playing || isThinkPause === true);

  const playNarrationFile = useCallback((src: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    try {
      if (audio.getAttribute('src') !== src) audio.src = src;
      audio.currentTime = 0;
      audio.playbackRate = speedRef.current;
      audio.volume = volume;
      void audio.play()?.catch(() => undefined);
    } catch {
      /* audio must never block playback */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volume]);

  const stopAudio = useCallback(() => {
    try {
      audioRef.current?.pause();
    } catch {
      /* ignore */
    }
  }, []);

  const cancelAllAudio = useCallback(() => {
    cancelSpeech();
    stopAudio();
  }, [stopAudio]);

  // "שאלה לחשיבה": when playback reaches the think scene, the bear asks
  // out loud and the timeline pauses until the child presses המשך
  // (auto-continues after 15s if nothing is pressed).
  const thinkEnteredRef = useRef(-1);
  const thinkAutoRef = useRef(false);
  useEffect(() => {
    if (!playing || !presenter || !currentSegment || currentScene?.kind !== 'thinkPause') return;
    if (thinkEnteredRef.current === currentSegment.index) return;
    thinkEnteredRef.current = currentSegment.index;
    thinkAutoRef.current = true;
    setPlaying(false);
    if (narrationOn) {
      if (narrationMode === 'file' && currentFile) {
        playNarrationFile(currentFile.src);
      } else if (narrationMode === 'tts') {
        try {
          hebrewNarrator.speak(narrationText, { rate: speedRef.current, volume });
        } catch {
          /* ignore */
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, presenter, currentSegment?.index, currentScene?.kind]);

  const resumeFromThink = useCallback(() => {
    cancelAllAudio();
    thinkAutoRef.current = false;
    if (!currentSegment) return;
    spokenKeyRef.current = '';
    setNarrationRun((run) => run + 1);
    const next = resumeTimeAfterSegment(timeline, currentSegment.index);
    setTime(next);
    if (next < total) setPlaying(true);
  }, [cancelAllAudio, currentSegment, setTime, timeline, total]);

  useEffect(() => {
    if (!presenter || !isThinkPause || playing || !thinkAutoRef.current) return;
    const timer = window.setTimeout(() => resumeFromThink(), 15_000);
    return () => window.clearTimeout(timer);
  }, [presenter, isThinkPause, playing, resumeFromThink]);

  // Restart the current scene's narration whenever the scene changes,
  // after a seek, or when speed/narration settings change the run.
  const spokenKeyRef = useRef('');

  // §40.5: setting changes apply immediately during playback — OFF
  // stops spoken audio at once (captions continue); ON starts the
  // current scene's narration.
  const narrationOnRef = useRef(narrationOn);
  useEffect(() => {
    const prev = narrationOnRef.current;
    narrationOnRef.current = narrationOn;
    if (prev === narrationOn) return;
    if (!narrationOn) {
      cancelAllAudio();
    } else {
      spokenKeyRef.current = '';
      setNarrationRun((run) => run + 1);
    }
  }, [narrationOn, cancelAllAudio]);
  useEffect(() => {
    if (!playing || !currentSegment || !currentScene) return;
    if (currentScene.kind === 'thinkPause') return;
    const key = `${currentSegment.index}:${narrationRun}:${narrationMode}`;
    if (spokenKeyRef.current === key) return;
    spokenKeyRef.current = key;
    if (!narrationOn) return;
    try {
      if (narrationMode === 'file' && currentFile) {
        playNarrationFile(currentFile.src);
      } else if (narrationMode === 'tts' && hasHebrewVoice) {
        const segmentEnd = currentSegment.end;
        hebrewNarrator.speak(narrationText, {
          rate: speedRef.current,
          volume,
          onEnd: () => {
            // Presenter: next scene starts only when narration ends.
            if (presenterRef.current && timeRef.current < segmentEnd) {
              setTime(segmentEnd);
            }
          },
        });
      }
    } catch {
      /* narration must never block playback */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    playing,
    narrationOn,
    narrationMode,
    hasHebrewVoice,
    currentSegment,
    currentScene,
    narrationRun,
    currentFile,
    narrationText,
    volume,
  ]);

  // Keep the file-audio element in sync with the volume control.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.playbackRate = speed;
  }, [volume, speed]);

  // Cancel speech on unmount and save the final position.
  useEffect(() => {
    return () => {
      cancelAllAudio();
      onPositionRef.current?.(timeRef.current);
    };
  }, [cancelAllAudio]);

  const resetNarrationRun = useCallback(() => {
    spokenKeyRef.current = '';
    thinkEnteredRef.current = -1;
    thinkAutoRef.current = false;
    setNarrationRun((run) => run + 1);
  }, []);

  const togglePlay = useCallback(() => {
    if (!playing && timeRef.current >= total) {
      endedRef.current = false;
      resetNarrationRun();
      setTime(0);
    }
    if (playing) cancelAllAudio();
    setPlaying((p) => !p);
  }, [playing, total, setTime, cancelAllAudio, resetNarrationRun]);

  const restart = useCallback(() => {
    cancelAllAudio();
    resetNarrationRun();
    endedRef.current = false;
    setTime(0);
  }, [setTime, cancelAllAudio, resetNarrationRun]);

  const seekTo = useCallback(
    (next: number) => {
      // Seeking jumps to the scene at that time and restarts its narration.
      cancelAllAudio();
      resetNarrationRun();
      setTime(next);
    },
    [setTime, cancelAllAudio, resetNarrationRun],
  );

  const skip = useCallback(
    (delta: number) => seekTo(seekBy(timeRef.current, delta, total)),
    [seekTo, total],
  );

  const toggleFullscreen = useCallback(() => {
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen?.();
      } else {
        void containerRef.current?.requestFullscreen?.();
      }
    } catch {
      /* fullscreen unavailable */
    }
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === ' ') {
      event.preventDefault();
      togglePlay();
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      skip(10);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      skip(-10);
    } else if (event.key.toLowerCase() === 'f') {
      toggleFullscreen();
    } else if (event.key.toLowerCase() === 'c') {
      setCaptionsOn((v) => !v);
    }
  };

  const speedLabel = SPEEDS.find((s) => s.value === speed)?.labelKey ?? 'speedNormal';

  return (
    <div
      className="video-player"
      ref={containerRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      aria-label={video.title}
    >
      <div className={`video-stage ${reducedMotion ? 'reduced-motion' : ''}`}>
        {presenter ? <audio ref={audioRef} preload="metadata" aria-hidden="true" /> : null}
        {presenter && currentSegment && currentScene ? (
          <div className="presenter-layout">
            <div className="presenter-area">
              <Mascot
                name="bear"
                mood={currentScene.pose ?? 'explaining'}
                talking={bearTalking}
                className="presenter-bear"
              />
              <div className="speech-bubble presenter-bubble">{narrationText}</div>
            </div>
            <div className="presenter-slide">
              <VideoScenes scene={currentScene} localTime={localTime} slideOnly />
            </div>
          </div>
        ) : currentSegment ? (
          <VideoScenes
            scene={effectiveScenes[currentSegment.index]}
            localTime={localTime}
          />
        ) : null}

        {isThinkPause && !playing ? (
          <div className="think-overlay" role="status">
            <p>{he.presenter.thinkWaiting}</p>
            <button type="button" className="button primary" onClick={resumeFromThink}>
              {he.presenter.thinkContinue}
            </button>
          </div>
        ) : null}

        {!playing && !isThinkPause ? (
          <button
            type="button"
            className="video-big-play"
            onClick={togglePlay}
            aria-label={ended ? he.videos.player.watchAgain : he.videos.player.play}
          >
            {ended ? '↺' : '▶'}
            <span>{ended ? he.videos.player.watchAgain : he.videos.player.play}</span>
          </button>
        ) : null}
      </div>

      {presenter && narrationMode === 'tts' ? (
        <p className="video-narration-notice" role="status">
          {he.presenter.deviceVoiceNotice}
        </p>
      ) : null}

      {captionsOn && currentSegment ? (
        <div className="video-captions" role="status" aria-live="polite">
          {currentSegment.caption.split(/\s+/).map((word, wordIndex, words) => {
            const segDuration = currentSegment.end - currentSegment.start;
            const segProgress = segDuration > 0 ? localTime / segDuration : 0;
            const activeWord = Math.floor(segProgress * words.length);
            return (
              <span
                key={wordIndex}
                className={wordIndex <= activeWord ? 'caption-word active' : 'caption-word'}
              >
                <MathText text={word} />{' '}
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="video-controls">
        <div className="video-control-row">
          <button
            type="button"
            className="icon-button"
            onClick={togglePlay}
            aria-label={playing ? he.videos.player.pause : he.videos.player.play}
          >
            {playing ? '⏸' : '▶'}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={restart}
            aria-label={he.videos.player.restart}
          >
            ↺
          </button>
          <button
            type="button"
            className="icon-button wide"
            onClick={() => skip(-10)}
            aria-label={he.videos.player.back10}
          >
            ⏪ 10
          </button>
          <button
            type="button"
            className="icon-button wide"
            onClick={() => skip(10)}
            aria-label={he.videos.player.forward10}
          >
            10 ⏩
          </button>
          <span className="video-time" dir="ltr">
            {formatClock(Math.floor(time))} / {formatClock(Math.floor(total))}
          </span>
        </div>

        <input
          type="range"
          className="video-progress"
          min={0}
          max={total}
          step={0.1}
          value={time}
          aria-label={he.videos.player.seek}
          onChange={(e) => seekTo(Number(e.target.value))}
        />

        <div className="video-control-row wrap">
          <label className="video-speed">
            {he.videos.player.speed}:
            <select
              value={speed}
              aria-label={he.videos.player.speed}
              onChange={(e) => {
                const nextSpeed = Number(e.target.value);
                if (narrationMode === 'file') {
                  // Keep the recording playing at the new rate.
                  if (audioRef.current) audioRef.current.playbackRate = nextSpeed;
                } else {
                  cancelAllAudio();
                  resetNarrationRun();
                }
                setSpeed(nextSpeed);
              }}
            >
              {SPEEDS.map((option) => (
                <option key={option.value} value={option.value}>
                  {he.videos.player[option.labelKey]} ×{option.value}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={captionsOn ? 'chip-button active small-chip' : 'chip-button small-chip'}
            aria-pressed={captionsOn}
            onClick={() => setCaptionsOn((v) => !v)}
          >
            💬 {he.videos.player.captions}
          </button>
          {/* §40: no player narration switch and no mute toggle — the
              settings narration toggle is the only control. The volume
              slider only sets loudness (synced with the settings-page
              slider) and disables itself while narration is off. */}
          {presenter || hasHebrewVoice ? (
            <label className="video-speed">
              {narrationOn ? he.videos.player.volume : he.videos.player.narrationOff}
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={volume}
                disabled={!narrationOn}
                aria-label={narrationOn ? he.videos.player.volume : he.videos.player.narrationOff}
                onChange={(e) => {
                  setSettingsVolume(Math.round(Number(e.target.value) * 100));
                }}
              />
            </label>
          ) : null}
          <span className="video-speed-label">
            {he.videos.player[speedLabel]} ×{speed}
          </span>
          <button
            type="button"
            className="icon-button"
            onClick={toggleFullscreen}
            aria-label={he.videos.player.fullscreen}
          >
            ⛶
          </button>
        </div>
      </div>
      <p className="video-keyboard-hint">{he.videos.player.keyboardHint}</p>
    </div>
  );
}

function FilePlayer({
  video,
  initialTime,
  onPositionChange,
  onEnded,
}: {
  video: VideoEntry;
  initialTime?: number;
} & PlayerCallbacks) {
  const source = video.source;
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  useStoreVersion();
  const narrationOn = getNarrationEnabled();
  // §40: loudness follows the settings volume. The file element's own
  // volume is set below; the boolean here only gates the mute state.
  const volumeOn = getSettingsVolume() > 0;

  if (source.type !== 'file') return null;

  const handleTimeUpdate = () => {
    const el = videoRef.current;
    if (el) onPositionChange?.(el.currentTime);
  };

  // §40/§41: with narration OFF in settings, file playback stays muted;
  // the level itself follows the settings volume slider.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !narrationOn || !volumeOn;
    el.volume = getSettingsVolume() / 100;
  }, [narrationOn, volumeOn]);

  if (failed) {
    return (
      <div className="card video-fallback" role="status">
        <p>🎬 {he.videos.notAvailable}</p>
      </div>
    );
  }

  return (
    <div className="video-player">
      <video
        ref={videoRef}
        className="video-file"
        controls
        muted={!narrationOn}
        preload="metadata"
        poster={source.poster}
        src={source.src}
        onError={() => setFailed(true)}
        onTimeUpdate={handleTimeUpdate}
        onEnded={() => onEnded?.()}
        onLoadedMetadata={(e) => {
          if (initialTime && initialTime > 0 && initialTime < e.currentTarget.duration - 2) {
            e.currentTarget.currentTime = initialTime;
          }
        }}
      >
        {source.captionsUrl ? (
          <track kind="captions" src={source.captionsUrl} srcLang="he" label="עברית" default />
        ) : null}
      </video>
    </div>
  );
}

function ExternalPlayer({ video }: { video: VideoEntry }) {
  const source = video.source;
  const [loaded, setLoaded] = useState(false);
  if (source.type !== 'external') return null;

  const isNocookie = source.embedUrl.startsWith('https://www.youtube-nocookie.com/embed/');
  if (!isNocookie) {
    return (
      <div className="card video-fallback" role="status">
        <p>🎬 {he.videos.externalFallback}</p>
      </div>
    );
  }

  return (
    <div className="video-player">
      <div className="video-stage external-stage">
        {loaded ? (
          <iframe
            className="video-iframe"
            src={source.embedUrl}
            title={video.title}
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="fullscreen; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="video-external-placeholder">
            <p>{he.videos.externalNotice}</p>
            <button type="button" className="button primary" onClick={() => setLoaded(true)}>
              ▶ {he.videos.loadExternal}
            </button>
          </div>
        )}
      </div>
      <p className="video-keyboard-hint">{he.videos.externalFallback}</p>
    </div>
  );
}

export default function VideoPlayer(props: {
  video: VideoEntry;
  initialTime?: number;
  onPositionChange?: (seconds: number) => void;
  onEnded?: () => void;
}) {
  const { video } = props;
  if (video.source.type === 'file') {
    return (
      <FilePlayer
        key={video.id}
        video={video}
        initialTime={props.initialTime}
        onPositionChange={props.onPositionChange}
        onEnded={props.onEnded}
      />
    );
  }
  if (video.source.type === 'external') {
    return <ExternalPlayer key={video.id} video={video} />;
  }
  return (
    <BuiltinPlayer
      key={video.id}
      video={video}
      initialTime={props.initialTime}
      onPositionChange={props.onPositionChange}
      onEnded={props.onEnded}
    />
  );
}
