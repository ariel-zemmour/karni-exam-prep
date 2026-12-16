import { beforeEach, describe, expect, it, vi } from 'vitest';
import { hebrewNarrator, resolveNarrationMode } from '../src/utils/hebrewNarrator';

class FakeUtterance {
  lang = '';
  rate = 1;
  volume = 1;
  voice: { lang: string; name: string } | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(public text: string) {}
}

interface MockSynthesis {
  voices: { lang: string; name: string }[];
  getVoices: () => { lang: string; name: string }[];
  speak: (u: FakeUtterance) => void;
  cancel: () => void;
  speaking: boolean;
  pending: boolean;
  addEventListener: () => void;
  removeEventListener: () => void;
}

let events: string[] = [];
let utterances: FakeUtterance[] = [];

function installMock(voices: { lang: string; name: string }[]) {
  events = [];
  utterances = [];
  const mock: MockSynthesis = {
    voices,
    getVoices() {
      return this.voices;
    },
    speak(u) {
      events.push('speak');
      utterances.push(u);
    },
    cancel() {
      events.push('cancel');
    },
    speaking: false,
    pending: false,
    addEventListener() {},
    removeEventListener() {},
  };
  (globalThis as unknown as { window: unknown }).window = {
    speechSynthesis: mock,
    SpeechSynthesisUtterance: FakeUtterance,
  };
  (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance =
    FakeUtterance;
  return mock;
}

describe('hebrewNarrator', () => {
  beforeEach(() => {
    installMock([
      { lang: 'en-US', name: 'English Voice' },
      { lang: 'he-IL', name: 'Hebrew Voice' },
    ]);
    hebrewNarrator.stop();
    events = [];
    utterances = [];
  });

  it('speaks with the Hebrew voice, he-IL lang and requested rate', () => {
    const id = hebrewNarrator.speak('שלום עולם', { rate: 0.8 });
    expect(id).not.toBeNull();
    expect(utterances).toHaveLength(1);
    expect(utterances[0].lang).toBe('he-IL');
    expect(utterances[0].voice?.name).toBe('Hebrew Voice');
    expect(utterances[0].rate).toBe(0.8);
    expect(hebrewNarrator.isSpeaking()).toBe(true);
  });

  it('cancels any previous speech before speaking (zero overlap)', () => {
    hebrewNarrator.speak('ראשון');
    events = [];
    hebrewNarrator.speak('שני');
    expect(events[0]).toBe('cancel');
    expect(events[1]).toBe('speak');
  });

  it('fires onEnd when the utterance ends and clears speaking state', () => {
    const onEnd = vi.fn();
    hebrewNarrator.speak('טקסט לדוגמה', { onEnd });
    utterances[0].onend?.();
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(hebrewNarrator.isSpeaking()).toBe(false);
  });

  it('stop() cancels and stale utterance callbacks are ignored', () => {
    const onEnd = vi.fn();
    hebrewNarrator.speak('טקסט לדוגמה', { onEnd });
    hebrewNarrator.stop();
    expect(events).toContain('cancel');
    utterances[0].onend?.();
    expect(onEnd).not.toHaveBeenCalled();
    expect(hebrewNarrator.isSpeaking()).toBe(false);
  });

  it('falls back cleanly when no Hebrew voice exists', () => {
    installMock([{ lang: 'en-US', name: 'English Voice' }]);
    expect(hebrewNarrator.hasHebrewVoice()).toBe(false);
    expect(hebrewNarrator.speak('שלום')).toBeNull();
    expect(utterances).toHaveLength(0);
  });

  it('presenter fallback order: file → device voice → reading pace', () => {
    expect(
      resolveNarrationMode({ hasMp3: true, hasVoice: true, narrationOn: true, muted: false }),
    ).toBe('file');
    expect(
      resolveNarrationMode({ hasMp3: false, hasVoice: true, narrationOn: true, muted: false }),
    ).toBe('tts');
    expect(
      resolveNarrationMode({ hasMp3: false, hasVoice: false, narrationOn: true, muted: false }),
    ).toBe('timer');
    // Muted or narration off always falls back to the reading-pace timer.
    expect(
      resolveNarrationMode({ hasMp3: true, hasVoice: true, narrationOn: true, muted: true }),
    ).toBe('timer');
    expect(
      resolveNarrationMode({ hasMp3: true, hasVoice: true, narrationOn: false, muted: false }),
    ).toBe('timer');
  });

  it('never throws when speechSynthesis is unavailable', () => {
    (globalThis as unknown as { window: { speechSynthesis?: unknown } }).window = {};
    expect(hebrewNarrator.isSupported()).toBe(false);
    expect(hebrewNarrator.hasHebrewVoice()).toBe(false);
    expect(hebrewNarrator.speak('שלום')).toBeNull();
    expect(() => hebrewNarrator.stop()).not.toThrow();
    expect(() => hebrewNarrator.prewarm()).not.toThrow();
  });
});
