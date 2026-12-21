import { useCallback, useEffect, useRef, useState } from 'react';
import { useStoreVersion } from '../hooks/useStoreVersion';
import { format, he } from '../i18n/he';
import {
  getNarrationEnabled,
  getReducedMotionForced,
  getSpeechRate,
} from '../lib/storage';
import { stepDuration } from '../lib/walkthrough';
import type { WalkthroughStep } from '../lib/walkthrough';
import { hebrewNarrator, useHasHebrewVoice } from '../utils/hebrewNarrator';
import FigureView from './FigureView';
import MathText from './MathText';
import { OPTION_LETTERS } from './QuestionCard';

function buildStepSpeeds() {
  return [
    { value: 1, label: he.walkthrough.normal },
    { value: 0.7, label: he.walkthrough.slow },
  ];
}

function beep(stepIndex: number): void {
  // Duck sound effects while the narrator is speaking.
  if (hebrewNarrator.isSpeaking()) return;
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 600 + stepIndex * 60;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.onended = () => {
      void ctx.close().catch(() => undefined);
    };
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.14);
  } catch {
    /* sound is optional */
  }
}

function PaperFoldVisual({
  dx,
  dy,
  phase,
}: {
  dx: number;
  dy: number;
  phase: 'folded' | 'unfoldH' | 'unfolded';
}) {
  const dot = (cx: number, cy: number) => (
    <circle cx={cx} cy={cy} r="9" fill="#5b4bdb" stroke="#241d4f" strokeWidth="2" />
  );
  const ox = dx * 80;
  const oy = dy * 80;
  return (
    <svg viewBox="0 0 200 200" className="paper-fold-svg" role="img" aria-label={he.walkthrough.stepsTitle}>
      <rect x="20" y="20" width="160" height="160" fill="#ffffff" opacity="0.35" />
      {phase !== 'folded' ? (
        <>
          <line x1="100" y1="20" x2="100" y2="180" stroke="#5b4bdb" strokeWidth="3" strokeDasharray="8 6" />
        </>
      ) : null}
      {phase === 'unfolded' ? (
        <line x1="20" y1="100" x2="180" y2="100" stroke="#5b4bdb" strokeWidth="3" strokeDasharray="8 6" />
      ) : null}
      {phase === 'folded' ? (
        <>
          <rect x="20" y="20" width="80" height="80" fill="#ffffff" stroke="#241d4f" strokeWidth="3" />
          {dot(60 + ox, 60 + oy)}
        </>
      ) : null}
      {phase === 'unfoldH' ? (
        <>
          <rect x="20" y="20" width="160" height="80" fill="#ffffff" stroke="#241d4f" strokeWidth="3" />
          {dot(60 + ox, 60 + oy)}
          {dot(140 - ox, 60 + oy)}
        </>
      ) : null}
      {phase === 'unfolded' ? (
        <>
          <rect x="20" y="20" width="160" height="160" fill="#ffffff" stroke="#241d4f" strokeWidth="3" />
          {dot(60 + ox, 60 + oy)}
          {dot(140 - ox, 60 + oy)}
          {dot(60 + ox, 140 - oy)}
          {dot(140 - ox, 140 - oy)}
        </>
      ) : null}
    </svg>
  );
}

function VisualState({ step }: { step: WalkthroughStep }) {
  const visual = step.visualState;
  switch (visual.kind) {
    case 'text':
      return (
        <div className="step-visual-text" dir={visual.ltr ? 'ltr' : 'rtl'}>
          {visual.lines.map((line) => (
            <p key={line}>
              <MathText text={line} />
            </p>
          ))}
        </div>
      );
    case 'figure':
      return (
        <div className="step-visual-figure">
          <FigureView figure={visual.figure} />
          {visual.nextFigure ? (
            <div className="scene-next-figure">
              <span>{he.games.next}:</span>
              <FigureView figure={visual.nextFigure} className="option-figure" />
            </div>
          ) : null}
        </div>
      );
    case 'options':
      return (
        <div className="options step-options">
          {visual.question.options.map((option, index) => {
            const classes = [
              'option-card',
              visual.highlightCorrect && index === visual.question.correctIndex
                ? 'is-correct'
                : '',
              visual.wrongIndex === index ? 'is-wrong' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <div key={index} className={classes} aria-hidden="true">
                <span className="option-letter">{OPTION_LETTERS[index]}</span>
                {option.figure ? (
                  <FigureView
                    figure={option.figure}
                    label={`אפשרות ${OPTION_LETTERS[index]}`}
                    className="option-figure"
                  />
                ) : (
                  <span className="option-text">
                    <MathText text={option.text ?? ''} />
                  </span>
                )}
                {visual.highlightCorrect && index === visual.question.correctIndex ? (
                  <span className="option-mark">✓</span>
                ) : null}
                {visual.wrongIndex === index ? <span className="option-mark">✗</span> : null}
              </div>
            );
          })}
        </div>
      );
    case 'cards':
      return (
        <div
          className="memory-board"
          style={{ gridTemplateColumns: `repeat(${visual.columns}, minmax(64px, 88px))` }}
        >
          {visual.cards.map((card, index) => (
            <div
              key={index}
              className={
                card.state === 'matched'
                  ? 'memory-card matched'
                  : card.state === 'revealed'
                    ? 'memory-card revealed'
                    : 'memory-card'
              }
              aria-hidden="true"
            >
              {card.state === 'hidden' ? '?' : card.symbol}
            </div>
          ))}
        </div>
      );
    case 'paperFold':
      return (
        <div className="step-visual-figure">
          <PaperFoldVisual dx={visual.dx} dy={visual.dy} phase={visual.phase} />
        </div>
      );
    case 'netHighlight':
      return (
        <div className="step-visual-figure">
          <FigureView figure={visual.figure} cellHighlights={visual.highlights} />
        </div>
      );
    case 'rotationArc':
      return (
        <div className="step-visual-figure rotation-visual">
          <div className="rotation-wrap">
            <FigureView figure={visual.figure} />
            <svg viewBox="0 0 200 200" className="rotation-arc" aria-hidden="true">
              <path
                d="M 100 18 A 82 82 0 0 1 182 100"
                fill="none"
                stroke="#f5a623"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <polygon points="182,88 198,104 176,112" fill="#f5a623" />
            </svg>
          </div>
          <p className="rotation-label">{visual.label}</p>
        </div>
      );
    case 'bars':
      return (
        <div className="step-bars">
          {visual.bars.map((bar) => (
            <div key={bar.label} className="step-bar-row">
              <span className="step-bar-label">{bar.label}</span>
              <span className="step-bar-track">
                {Array.from({ length: bar.segments }, (_, i) => (
                  <span
                    key={i}
                    className={i < bar.filled ? 'step-bar-seg filled' : 'step-bar-seg'}
                  />
                ))}
              </span>
            </div>
          ))}
        </div>
      );
    case 'tiles':
      return (
        <div className="step-visual-tiles">
          <div className="word-built" aria-hidden="true">
            {visual.built || '□'}
          </div>
          <div className="word-tiles">
            {visual.tiles.map((tile, index) => (
              <span key={index} className="word-tile" aria-hidden="true">
                {tile}
              </span>
            ))}
          </div>
        </div>
      );
    default:
      return null;
  }
}

interface StepPlayerProps {
  steps: WalkthroughStep[];
  title?: string;
}

/**
 * Unified step-by-step walkthrough player.
 * One requestAnimationFrame clock drives every automatic transition;
 * step 1 renders synchronously on mount (frame 0, no delay), and the
 * visual state + Hebrew caption always update in the same render.
 */
export default function StepPlayer({ steps, title }: StepPlayerProps) {
  useStoreVersion();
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
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [soundOn, setSoundOn] = useState(true);
  // §40: narration is governed only by the settings toggle (already
  // subscribed via useStoreVersion above) — no local switch.
  const narrationOn = getNarrationEnabled();
  const narrationOnRef = useRef(narrationOn);
  narrationOnRef.current = narrationOn;
  const [speakingStep, setSpeakingStep] = useState<number | null>(null);
  const [restartToken, setRestartToken] = useState(0);
  const hasHebrewVoice = useHasHebrewVoice();
  const pendingAdvanceRef = useRef<number | null>(null);

  const elapsedRef = useRef(0);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const stepIndexRef = useRef(0);
  playingRef.current = playing;
  speedRef.current = speed;
  stepIndexRef.current = stepIndex;

  const currentStep = steps[stepIndex];
  const totalSteps = steps.length;

  const goToStep = useCallback(
    (index: number) => {
      const clamped = Math.min(Math.max(0, index), Math.max(0, totalSteps - 1));
      elapsedRef.current = 0;
      setStepIndex(clamped);
    },
    [totalSteps],
  );

  // Autoplay starts on the next frame; step 1 is already visible (frame 0).
  useEffect(() => {
    if (!reducedMotion) setPlaying(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Single unified clock: advances within the current step, then moves on.
  // When narration is active it drives advancement instead (see below).
  useEffect(() => {
    if (!playing || (narrationOn && hasHebrewVoice)) return;
    let raf = 0;
    let lastTs: number | null = null;
    const loop = (ts: number) => {
      if (lastTs === null) {
        lastTs = ts;
        raf = window.requestAnimationFrame(loop);
        return;
      }
      const deltaMs = ts - lastTs;
      lastTs = ts;
      elapsedRef.current += deltaMs * speedRef.current;
      const step = steps[stepIndexRef.current];
      if (step && elapsedRef.current >= stepDuration(step)) {
        if (stepIndexRef.current >= steps.length - 1) {
          setPlaying(false);
          return;
        }
        elapsedRef.current = 0;
        setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
      }
      if (playingRef.current) raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [playing, steps, narrationOn, hasHebrewVoice]);

  // Voice-driven advancement: the utterance for this exact step starts in
  // the same tick as the visual state change, and the next step begins
  // 450ms after the utterance ends. Cleanup (pause, manual navigation,
  // unmount, speed change) cancels speech instantly.
  const narrationRate = Math.min(getSpeechRate(), speed < 1 ? 0.8 : 1);
  useEffect(() => {
    if (!playing || !narrationOn || !hasHebrewVoice) {
      setSpeakingStep(null);
      return;
    }
    const step = steps[stepIndex];
    if (!step) return;
    let cancelled = false;
    const utteranceId = hebrewNarrator.speak(step.captionHe, {
      rate: narrationRate,
      onEnd: () => {
        if (cancelled) return;
        setSpeakingStep(null);
        const deadline = performance.now() + 450;
        const tick = (now: number) => {
          if (cancelled) return;
          if (now >= deadline) {
            if (playingRef.current && stepIndexRef.current === stepIndex) {
              if (stepIndex >= steps.length - 1) {
                setPlaying(false);
              } else {
                elapsedRef.current = 0;
                setStepIndex(stepIndex + 1);
              }
            }
            return;
          }
          pendingAdvanceRef.current = window.requestAnimationFrame(tick);
        };
        pendingAdvanceRef.current = window.requestAnimationFrame(tick);
      },
      onError: () => {
        if (!cancelled) setSpeakingStep(null);
      },
    });
    if (utteranceId !== null) setSpeakingStep(stepIndex);
    return () => {
      cancelled = true;
      if (pendingAdvanceRef.current !== null) {
        window.cancelAnimationFrame(pendingAdvanceRef.current);
        pendingAdvanceRef.current = null;
      }
      hebrewNarrator.stop();
      setSpeakingStep(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, playing, narrationOn, hasHebrewVoice, restartToken, steps]);

  // Sound cue fires on the exact state transition, never on a timer.
  // Ducked automatically while the narrator is speaking.
  const firstRenderRef = useRef(true);
  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (soundOn && playing && !(narrationOn && hasHebrewVoice)) beep(stepIndex);
  }, [stepIndex, soundOn, playing, narrationOn, hasHebrewVoice]);

  // §40.5: turning narration OFF in settings stops speech at once.
  useEffect(() => {
    if (!narrationOn) {
      hebrewNarrator.stop();
      setSpeakingStep(null);
    }
  }, [narrationOn]);

  // Closing/unmounting the player stops narration immediately.
  useEffect(() => {
    return () => {
      hebrewNarrator.stop();
    };
  }, []);

  if (!currentStep) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex >= totalSteps - 1;

  const togglePlay = () => {
    if (!playing && isLast) {
      elapsedRef.current = 0;
      setStepIndex(0);
    }
    setPlaying((p) => !p);
  };

  const handleRestart = () => {
    elapsedRef.current = 0;
    setStepIndex(0);
    setRestartToken((token) => token + 1);
  };

  const isSpeaking = speakingStep === stepIndex;

  return (
    <div
      className={isSpeaking ? 'step-player speaking' : 'step-player'}
      aria-label={title ?? he.walkthrough.showAnimated}
    >
      {title ? <h3 className="step-player-title">{title}</h3> : null}

      <div className="step-stage">
        <VisualState step={currentStep} />
        {isSpeaking ? (
          <span className="step-speaking-icon" aria-hidden="true">
            🔊
          </span>
        ) : null}
      </div>

      <p className="step-caption" role="status" aria-live="polite">
        <MathText text={currentStep.captionHe} />
      </p>

      <div className="step-dots" role="group" aria-label={he.walkthrough.stepsTitle}>
        {steps.map((step, index) => (
          <button
            key={step.stepNumber}
            type="button"
            className={index === stepIndex ? 'step-dot active' : 'step-dot'}
            aria-label={format(he.walkthrough.stepOf, {
              current: index + 1,
              total: totalSteps,
            })}
            aria-pressed={index === stepIndex}
            onClick={() => goToStep(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      <div className="step-controls">
        <span className="step-counter">
          {format(he.walkthrough.stepOf, { current: stepIndex + 1, total: totalSteps })}
        </span>
        <button
          type="button"
          className="button small"
          disabled={isFirst}
          onClick={() => goToStep(stepIndex - 1)}
        >
          → {he.walkthrough.prevStep}
        </button>
        <button
          type="button"
          className="button small primary"
          onClick={togglePlay}
          aria-label={playing ? he.walkthrough.pause : he.walkthrough.play}
        >
          {playing ? `⏸ ${he.walkthrough.pause}` : `▶ ${he.walkthrough.play}`}
        </button>
        <button
          type="button"
          className="button small"
          disabled={isLast}
          onClick={() => goToStep(stepIndex + 1)}
        >
          {he.walkthrough.nextStep} ←
        </button>
        <button
          type="button"
          className="button small"
          onClick={handleRestart}
        >
          ↺ {he.walkthrough.restart}
        </button>
      </div>

      <div className="step-controls">
        <span>{he.walkthrough.speed}:</span>
        {buildStepSpeeds().map((option) => (
          <button
            key={option.value}
            type="button"
            className={speed === option.value ? 'chip-button active small-chip' : 'chip-button small-chip'}
            aria-pressed={speed === option.value}
            onClick={() => setSpeed(option.value)}
          >
            {option.label} ×{option.value}
          </button>
        ))}
        <button
          type="button"
          className="chip-button small-chip"
          aria-pressed={soundOn}
          onClick={() => setSoundOn((v) => !v)}
        >
          {soundOn ? '🔊' : '🔇'} {he.walkthrough.sound}
        </button>
        {/* §40: no local narration switch here — the settings toggle is the only control. */}
      </div>
      {narrationOn && !hasHebrewVoice ? (
        <p className="step-player-notice" role="status">
          {he.narration.notSupported}
        </p>
      ) : null}
    </div>
  );
}
