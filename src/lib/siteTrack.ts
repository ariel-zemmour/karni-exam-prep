import type { Quiz, Question } from '../types';
import type { ContentSet } from '../config/exam';
import type { VideoEntry } from '../data/videos';
import { getSiteTrack } from './storage';

export type { SiteTrack } from './storage';
export { getSiteTrack, setSiteTrack } from './storage';

/** §56.1: the two separate content sets that never mix. */
export type { ContentSet };

export function isGiftedView(): boolean {
  return getSiteTrack() === 'lev';
}

/** Back-compat alias (§54/§55 naming): 'lev' is the Gifted view. */
export function isLevMode(): boolean {
  return isGiftedView();
}

/** The content set shown in the current view (§56.1). */
export function currentContentSet(): ContentSet {
  return isGiftedView() ? 'gifted' : 'karni';
}

/** §56.1: every library item carries its content set in `track`. */
export function contentTrackOf(item: { contentTrack?: ContentSet }): ContentSet {
  return item.contentTrack ?? 'karni';
}

export function quizBelongsToView(
  quiz: Pick<Quiz, 'contentTrack'>,
  view: ContentSet = currentContentSet(),
): boolean {
  return contentTrackOf(quiz) === view;
}

export function questionBelongsToView(
  question: Pick<Question, 'contentTrack'>,
  view: ContentSet = currentContentSet(),
): boolean {
  return contentTrackOf(question) === view;
}

/** §56.3: in the Gifted view the videos page shows only gifted videos. */
export function isGiftedVideo(video: Pick<VideoEntry, 'contentTrack'>): boolean {
  return contentTrackOf(video) === 'gifted';
}

/** Legacy §54 helper kept for older imports (now delegates to §56). */
export function isLevVideo(video: Pick<VideoEntry, 'contentTrack'>): boolean {
  return isGiftedVideo(video);
}
