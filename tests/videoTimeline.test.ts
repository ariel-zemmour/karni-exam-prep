import { describe, expect, it } from 'vitest';
import {
  advanceTime,
  buildTimeline,
  buildTimelineWithDurations,
  captionAtTime,
  captionDurationMs,
  clampTime,
  findSceneIndex,
  resumeTimeAfterSegment,
  seekBy,
  segmentAtTime,
  totalDuration,
} from '../src/lib/videoTimeline';
import { videos } from '../src/data/videos';

const segments = [
  { duration: 10, caption: 'ראשון' },
  { duration: 5, caption: 'שני' },
  { duration: 20, caption: 'שלישי' },
];

describe('videoTimeline', () => {
  it('builds contiguous segments and total duration', () => {
    const timeline = buildTimeline(segments);
    expect(totalDuration(segments)).toBe(35);
    expect(timeline.map((s) => [s.start, s.end])).toEqual([
      [0, 10],
      [10, 15],
      [15, 35],
    ]);
  });

  it('finds the segment and caption at a given time', () => {
    const timeline = buildTimeline(segments);
    expect(segmentAtTime(timeline, 0)?.index).toBe(0);
    expect(segmentAtTime(timeline, 9.9)?.index).toBe(0);
    expect(segmentAtTime(timeline, 10)?.index).toBe(1);
    expect(segmentAtTime(timeline, 34)?.index).toBe(2);
    expect(segmentAtTime(timeline, 999)?.index).toBe(2);
    expect(captionAtTime(timeline, 12)).toBe('שני');
  });

  it('seeking backward and forward is clamped and reversible', () => {
    expect(seekBy(20, -5, 35)).toBe(15);
    expect(seekBy(20, 100, 35)).toBe(35);
    expect(seekBy(2, -50, 35)).toBe(0);
    expect(clampTime(-3, 35)).toBe(0);
    expect(clampTime(40, 35)).toBe(35);
    expect(Number.isNaN(clampTime(Number.NaN, 35))).toBe(false);
  });

  it('advance respects speed and pauses cleanly at zero elapsed', () => {
    expect(advanceTime(10, 2, 1, 35)).toBe(12);
    expect(advanceTime(10, 2, 1.5, 35)).toBe(13);
    expect(advanceTime(10, 2, 0.75, 35)).toBeCloseTo(11.5);
    expect(advanceTime(10, 0, 2, 35)).toBe(10);
    expect(advanceTime(34, 5, 2, 35)).toBe(35);
  });

  it('speed change does not move the current position by itself', () => {
    const before = advanceTime(10, 0, 0.75, 35);
    const after = advanceTime(10, 0, 1.5, 35);
    expect(before).toBe(10);
    expect(after).toBe(10);
  });
});

describe('caption pacing', () => {
  it('computes scene duration from caption length with a 3s floor and 14s cap', () => {
    expect(captionDurationMs('מילה אחת', 500)).toBe(3000);
    expect(captionDurationMs(Array(20).fill('מילה').join(' '), 500)).toBe(10_000);
    expect(captionDurationMs(Array(60).fill('מילה').join(' '), 500)).toBe(14_000);
    expect(captionDurationMs('שלוש מילים כאן', 750)).toBe(3000);
  });
});

describe('video catalog', () => {
  it('has at least 36 built-in videos with contiguous captions', () => {
    const builtin = videos.filter((v) => v.source.type === 'builtin');
    expect(builtin.length).toBeGreaterThanOrEqual(36);
    for (const video of builtin) {
      if (video.format === 'presenter') {
        if (video.audience === 'kids') {
          expect(video.durationSeconds).toBeGreaterThanOrEqual(90);
          expect(video.durationSeconds).toBeLessThanOrEqual(180);
        } else {
          expect(video.durationSeconds).toBeLessThanOrEqual(240);
        }
      } else if (video.audience === 'kids') {
        expect(video.durationSeconds).toBeGreaterThanOrEqual(90);
        expect(video.durationSeconds).toBeLessThanOrEqual(150);
      } else {
        expect(video.durationSeconds).toBeLessThanOrEqual(180);
      }
      expect(video.takeaways.length).toBeGreaterThanOrEqual(3);
      expect(video.quizQuestionIds.length).toBeGreaterThanOrEqual(2);
      expect(video.quizQuestionIds.length).toBeLessThanOrEqual(3);
      expect(video.scenes.some((s) => s.kind === 'workedExample')).toBe(true);
      expect(video.scenes.some((s) => s.kind === 'eliminate')).toBe(true);
      const normalizedBullets = new Set(video.bullets.map((b) => b.trim()));
      for (const takeaway of video.takeaways) {
        expect(normalizedBullets.has(takeaway.trim())).toBe(false);
      }
      const timeline = buildTimeline(video.scenes);
      expect(Math.abs(timeline[timeline.length - 1].end - video.durationSeconds)).toBeLessThanOrEqual(1);
      expect(timeline[0].start).toBe(0);
    }
  });

  it('video ids are unique', () => {
    const ids = videos.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('presenter timeline', () => {
  it('keeps animated format only for the s1 concept series', () => {
    const builtin = videos.filter((v) => v.source.type === 'builtin');
    const animated = builtin.filter((v) => v.format === 'animated');
    const presenters = builtin.filter((v) => v.format === 'presenter');
    expect(presenters.length).toBeGreaterThanOrEqual(30);
    for (const video of animated) expect(video.seriesId).toBe('s1');
    for (const video of presenters) expect(video.seriesId).not.toBe('s1');
  });

  it('every presenter scene has narration, a stable id and a bear pose', () => {
    const presenters = videos.filter(
      (v) => v.source.type === 'builtin' && v.format === 'presenter',
    );
    for (const video of presenters) {
      for (const scene of video.scenes) {
        expect(scene.id, `${video.id} scene id`).toBeTruthy();
        expect(scene.narration?.trim().length).toBeGreaterThan(0);
        expect(scene.pose).toBeTruthy();
      }
      // A think pause exists in the worked example, before the steps.
      const thinkIndex = findSceneIndex(video.scenes, 'thinkPause');
      const firstStep = findSceneIndex(video.scenes, 'workedExample');
      expect(thinkIndex).toBeGreaterThanOrEqual(0);
      expect(thinkIndex).toBeLessThan(firstStep);
    }
  });

  it('buildTimelineWithDurations applies prerecorded narration lengths', () => {
    const timeline = buildTimelineWithDurations(segments, [4, undefined, 10]);
    expect(timeline.map((s) => [s.start, s.end])).toEqual([
      [0, 4],
      [4, 9],
      [9, 19],
    ]);
    // Seeking to any time lands in the scene that owns it.
    expect(segmentAtTime(timeline, 3.9)?.index).toBe(0);
    expect(segmentAtTime(timeline, 8)?.index).toBe(1);
    expect(segmentAtTime(timeline, 18)?.index).toBe(2);
  });

  it('resume after a think pause jumps to the next scene start', () => {
    const timeline = buildTimeline(segments);
    expect(resumeTimeAfterSegment(timeline, 0)).toBe(10);
    expect(resumeTimeAfterSegment(timeline, 1)).toBe(15);
    expect(resumeTimeAfterSegment(timeline, 2)).toBe(35);
  });
});
