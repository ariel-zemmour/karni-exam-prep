import type { Quiz } from '../types';
import type { TopicId, TrackId } from '../config/exam';
import type { VideoEntry } from '../data/videos';
import { GAME_META } from '../games/meta';
import type { GameWorld } from '../games/meta';
import { getSiteTrack } from './storage';

export type { SiteTrack } from './storage';
export { getSiteTrack, setSiteTrack } from './storage';

/** §54.3: the three Lev-track content areas. */
export type LevArea = 'karni' | 'gifted' | 'reports';

export function quizArea(quiz: Pick<Quiz, 'track'>): LevArea {
  if (quiz.track === ('gifted' as TrackId)) return 'gifted';
  if (quiz.track === ('reports' as TrackId)) return 'reports';
  return 'karni';
}

/** Chapters of the Lev track (grades 7–9 structure + reading). */
export const LEV_TOPICS: TopicId[] = [
  'reading',
  'arithmetic',
  'wordproblems',
  'series',
  'verbal',
  'sentences',
  'logic',
  'figures',
  'mechanics',
];

export function isLevMode(): boolean {
  return getSiteTrack() === 'lev';
}

/**
 * Videos matching the Lev track: the general and stage-b (advanced
 * thinking) libraries. The stage-a (young readers) library is hidden
 * in Lev mode, not deleted (§54.3).
 */
export function isLevVideo(video: Pick<VideoEntry, 'track'>): boolean {
  return video.track !== 'stage-a';
}

/** A game world belongs to the Lev track if any of its games draws Lev topics. */
export function isLevWorld(world: GameWorld): boolean {
  return world.gameIds.some((gameId) =>
    GAME_META[gameId].topics.some((topic) => LEV_TOPICS.includes(topic)),
  );
}
