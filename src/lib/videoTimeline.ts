/** Pure timeline helpers for the built-in animated video player. */

export interface TimedSegment {
  duration: number;
  caption: string;
}

export interface TimelineSegment extends TimedSegment {
  start: number;
  end: number;
  index: number;
}

export function buildTimeline(segments: readonly TimedSegment[]): TimelineSegment[] {
  let cursor = 0;
  return segments.map((segment, index) => {
    const duration = Math.max(0, segment.duration);
    const built: TimelineSegment = {
      duration,
      caption: segment.caption,
      start: cursor,
      end: cursor + duration,
      index,
    };
    cursor += duration;
    return built;
  });
}

/**
 * Minimum on-screen time for a caption: about 150ms per Hebrew word is
 * the floor for adults; child videos use a slower default pace so every
 * caption is fully readable. Always at least 3 seconds, capped at 14s.
 */
export function captionDurationMs(caption: string, msPerWord = 500): number {
  const words = caption.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(14_000, Math.max(3_000, words * msPerWord));
}

export function totalDuration(segments: readonly TimedSegment[]): number {
  return segments.reduce((sum, s) => sum + Math.max(0, s.duration), 0);
}

export function clampTime(time: number, total: number): number {
  if (!Number.isFinite(time)) return 0;
  return Math.min(Math.max(0, time), Math.max(0, total));
}

/** Advance playback time by a real elapsed delta at the given speed. */
export function advanceTime(time: number, elapsedSeconds: number, speed: number, total: number): number {
  const safeSpeed = Number.isFinite(speed) && speed > 0 ? speed : 1;
  const safeElapsed = Number.isFinite(elapsedSeconds) ? Math.max(0, elapsedSeconds) : 0;
  return clampTime(time + safeElapsed * safeSpeed, total);
}

/** Seek by a delta (seconds), clamped to the media bounds. */
export function seekBy(time: number, deltaSeconds: number, total: number): number {
  return clampTime(time + deltaSeconds, total);
}

/** Segment active at a given time (last segment wins at the exact end). */
export function segmentAtTime(
  timeline: readonly TimelineSegment[],
  time: number,
): TimelineSegment | null {
  if (timeline.length === 0) return null;
  const total = timeline[timeline.length - 1].end;
  const t = clampTime(time, total);
  for (const segment of timeline) {
    if (t < segment.end) return segment;
  }
  return timeline[timeline.length - 1];
}

export function captionAtTime(
  timeline: readonly TimelineSegment[],
  time: number,
): string {
  return segmentAtTime(timeline, time)?.caption ?? '';
}

/**
 * Presenter timeline: like buildTimeline, but a scene whose prerecorded
 * narration file has a known duration uses that duration instead of the
 * text-estimated one, so the scene length equals its narration length.
 */
export function buildTimelineWithDurations(
  segments: readonly TimedSegment[],
  durations?: readonly (number | undefined)[],
): TimelineSegment[] {
  if (!durations) return buildTimeline(segments);
  return buildTimeline(
    segments.map((segment, index) => {
      const override = durations[index];
      return override !== undefined && Number.isFinite(override) && override > 0
        ? { ...segment, duration: override }
        : segment;
    }),
  );
}

/** Start time of the segment after `index` (total duration when last). */
export function resumeTimeAfterSegment(
  timeline: readonly TimelineSegment[],
  index: number,
): number {
  const segment = timeline[index];
  if (!segment) return timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
  return segment.end;
}

/** Index of the first scene of the given kind, or -1. */
export function findSceneIndex<T extends { kind?: string }>(
  scenes: readonly T[],
  kind: string,
): number {
  return scenes.findIndex((scene) => scene.kind === kind);
}
