import { beforeEach, describe, expect, it } from 'vitest';
import {
  getGameRecord,
  getName,
  getQuizProgress,
  getResume,
  getNarrationEnabled,
  getSoundMuted,
  getSpeechRate,
  getSpeechRateSlow,
  getSummary,
  getVideoRecord,
  markVideoWatched,
  recordGameResult,
  recordQuizResult,
  resetAll,
  saveQuizProgress,
  setName,
  setNarrationEnabled,
  setSoundMuted,
  setSpeechRateSlow,
  setResume,
  setVideoPosition,
} from '../src/lib/storage';

describe('storage', () => {
  beforeEach(() => {
    resetAll();
    try {
      localStorage.clear();
    } catch {
      /* ignore */
    }
  });

  it('stores the child name trimmed', () => {
    setName('  דני  ');
    expect(getName()).toBe('דני');
  });

  it('saves and loads quiz progress', () => {
    saveQuizProgress('sheet-1', { answers: { q1: 2 }, flagged: ['q1'] });
    const progress = getQuizProgress('sheet-1');
    expect(progress.answers).toEqual({ q1: 2 });
    expect(progress.flagged).toEqual(['q1']);
  });

  it('recordQuizResult keeps the best score', () => {
    recordQuizResult('exam-1', 80);
    recordQuizResult('exam-1', 60);
    const progress = getQuizProgress('exam-1');
    expect(progress.best).toBe(80);
    expect(progress.last).toBe(60);
    expect(progress.completed).toBe(true);
  });

  it('game records track plays and best per difficulty', () => {
    const first = recordGameResult('mathRace', 50, '2');
    expect(first.isNewBest).toBe(true);
    const second = recordGameResult('mathRace', 30, '2');
    expect(second.isNewBest).toBe(false);
    const record = getGameRecord('mathRace');
    expect(record.best).toBe(50);
    expect(record.plays).toBe(2);
    expect(record.byDifficulty['2']).toBe(50);
  });

  it('resume pointer round-trips', () => {
    setResume({ kind: 'review', id: 'sheet-9', ts: 123 });
    expect(getResume()?.id).toBe('sheet-9');
  });

  it('narration and sound settings round-trip with defaults', () => {
    expect(getNarrationEnabled()).toBe(true);
    expect(getSpeechRateSlow()).toBe(false);
    expect(getSpeechRate()).toBe(1);
    expect(getSoundMuted()).toBe(false);

    setNarrationEnabled(false);
    setSpeechRateSlow(true);
    setSoundMuted(true);

    expect(getNarrationEnabled()).toBe(false);
    expect(getSpeechRate()).toBe(0.8);
    expect(getSoundMuted()).toBe(true);
  });

  it('video position saves and resumes, and marks watched at the end', () => {
    setVideoPosition('v1', 42, 100);
    expect(getVideoRecord('v1').position).toBe(42);
    expect(getVideoRecord('v1').watched).toBe(false);
    setVideoPosition('v1', 99, 100);
    expect(getVideoRecord('v1').watched).toBe(true);
  });

  it('markVideoWatched and summary count watched videos', () => {
    markVideoWatched('v1', 100, 100);
    markVideoWatched('v2', 60, 60);
    setVideoPosition('v3', 10, 90);
    expect(getVideoRecord('v1').watched).toBe(true);
    expect(getVideoRecord('v3').watched).toBe(false);
    expect(getSummary().videosWatched).toBe(2);
  });
});
