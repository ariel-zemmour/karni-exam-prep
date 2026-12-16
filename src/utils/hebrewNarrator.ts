import { useEffect, useState } from 'react';
import { getSettingsVolume } from '../lib/storage';

/**
 * Central Hebrew text-to-speech controller built on the native Web Speech
 * API. Fully offline: no external TTS services, no audio files.
 * Every entry point is safe when speech is unsupported or no Hebrew
 * voice is installed — callers fall back to the text-length timer.
 */

export interface SpeakOptions {
  rate?: number;
  volume?: number;
  onEnd?: () => void;
  onError?: () => void;
}

type UtteranceCtor = new (text: string) => SpeechSynthesisUtterance;
type SpeakingListener = (utteranceId: number | null) => void;
type VoicesListener = () => void;

let voiceCache: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
const voicesListeners = new Set<VoicesListener>();
const speakingListeners = new Set<SpeakingListener>();

let utteranceCounter = 0;
let activeUtteranceId: number | null = null;

function getSynthesis(): SpeechSynthesis | null {
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      return window.speechSynthesis;
    }
  } catch {
    return null;
  }
  return null;
}

function getUtteranceCtor(): UtteranceCtor | null {
  try {
    const fromGlobal = (globalThis as { SpeechSynthesisUtterance?: UtteranceCtor })
      .SpeechSynthesisUtterance;
    if (fromGlobal) return fromGlobal;
    if (typeof window !== 'undefined' && 'SpeechSynthesisUtterance' in window) {
      return (window as unknown as { SpeechSynthesisUtterance: UtteranceCtor })
        .SpeechSynthesisUtterance;
    }
  } catch {
    return null;
  }
  return null;
}

function refreshVoices(): SpeechSynthesisVoice[] {
  const synthesis = getSynthesis();
  if (!synthesis) return voiceCache;
  try {
    const voices = synthesis.getVoices();
    if (voices && voices.length > 0) voiceCache = voices;
  } catch {
    /* keep cache */
  }
  return voiceCache;
}

function notifyVoicesChanged(): void {
  refreshVoices();
  voicesListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      /* ignore */
    }
  });
}

function notifySpeaking(): void {
  speakingListeners.forEach((listener) => {
    try {
      listener(activeUtteranceId);
    } catch {
      /* ignore */
    }
  });
}

function pickHebrewVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const exact = voices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'he-il');
  if (exact) return exact;
  return voices.find((v) => v.lang.toLowerCase().startsWith('he')) ?? null;
}

export const hebrewNarrator = {
  isSupported(): boolean {
    return getSynthesis() !== null && getUtteranceCtor() !== null;
  },

  hasHebrewVoice(): boolean {
    if (!this.isSupported()) return false;
    return pickHebrewVoice(refreshVoices()) !== null;
  },

  getHebrewVoice(): SpeechSynthesisVoice | null {
    if (!this.isSupported()) return null;
    return pickHebrewVoice(refreshVoices());
  },

  /** Warm up the voice list on app mount and clear any stuck queue. */
  prewarm(): void {
    const synthesis = getSynthesis();
    if (!synthesis) return;
    try {
      refreshVoices();
    } catch {
      /* ignore */
    }
    if (!voicesListenerAttached) {
      voicesListenerAttached = true;
      try {
        synthesis.addEventListener?.('voiceschanged', notifyVoicesChanged);
      } catch {
        /* older engines expose onvoiceschanged only */
        try {
          synthesis.onvoiceschanged = notifyVoicesChanged;
        } catch {
          /* ignore */
        }
      }
    }
    try {
      if (synthesis.pending || synthesis.speaking) synthesis.cancel();
    } catch {
      /* ignore */
    }
  },

  subscribeVoices(listener: VoicesListener): () => void {
    voicesListeners.add(listener);
    this.prewarm();
    return () => {
      voicesListeners.delete(listener);
    };
  },

  subscribeSpeaking(listener: SpeakingListener): () => void {
    speakingListeners.add(listener);
    listener(activeUtteranceId);
    return () => {
      speakingListeners.delete(listener);
    };
  },

  isSpeaking(): boolean {
    return activeUtteranceId !== null;
  },

  getSpeakingId(): number | null {
    return activeUtteranceId;
  },

  stop(): void {
    utteranceCounter += 1;
    activeUtteranceId = null;
    notifySpeaking();
    try {
      getSynthesis()?.cancel();
    } catch {
      /* ignore */
    }
  },

  /**
   * Speak Hebrew text now. Cancels any previous utterance first so the
   * first word starts in the same tick. Returns the utterance id, or
   * null when speech is unavailable (callers use the timer fallback).
   */
  speak(text: string, options: SpeakOptions = {}): number | null {
    const synthesis = getSynthesis();
    const Ctor = getUtteranceCtor();
    const cleanText = text.trim();
    if (!synthesis || !Ctor || !cleanText) return null;
    const voice = this.getHebrewVoice();
    if (!voice) return null;

    // Interrupt whatever is queued so audio never overlaps the next step.
    this.stop();

    const id = ++utteranceCounter;
    let utterance: SpeechSynthesisUtterance;
    try {
      utterance = new Ctor(cleanText);
    } catch {
      return null;
    }
    utterance.lang = 'he-IL';
    utterance.voice = voice;
    utterance.rate = options.rate ?? 1;
    utterance.volume = options.volume ?? getSettingsVolume() / 100;

    let settled = false;
    const settle = (failed: boolean) => {
      if (settled) return;
      settled = true;
      if (activeUtteranceId === id) {
        activeUtteranceId = null;
        notifySpeaking();
      }
      if (failed) options.onError?.();
      else options.onEnd?.();
    };
    utterance.onend = () => {
      if (activeUtteranceId === id) settle(false);
    };
    utterance.onerror = () => {
      if (activeUtteranceId === id) settle(true);
    };

    activeUtteranceId = id;
    notifySpeaking();
    try {
      synthesis.speak(utterance);
    } catch {
      activeUtteranceId = null;
      notifySpeaking();
      options.onError?.();
      return null;
    }
    return id;
  },
};

export type NarrationMode = 'file' | 'tts' | 'timer';

/**
 * Audio fallback order for presenter scenes:
 * prerecorded file → device Hebrew voice → reading-pace timer.
 */
export function resolveNarrationMode(options: {
  hasMp3: boolean;
  hasVoice: boolean;
  narrationOn: boolean;
  muted: boolean;
}): NarrationMode {
  if (!options.narrationOn || options.muted) return 'timer';
  if (options.hasMp3) return 'file';
  if (options.hasVoice) return 'tts';
  return 'timer';
}

/** React hook: whether a Hebrew voice is currently available. */
export function useHasHebrewVoice(): boolean {
  const [available, setAvailable] = useState<boolean>(() => hebrewNarrator.hasHebrewVoice());
  useEffect(() => {
    const update = () => setAvailable(hebrewNarrator.hasHebrewVoice());
    update();
    return hebrewNarrator.subscribeVoices(update);
  }, []);
  return available;
}
