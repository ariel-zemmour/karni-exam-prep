/**
 * Verified external video entries (source type "external").
 *
 * This list ships EMPTY on purpose. Never invent video IDs or URLs:
 * add an entry here only after verifying that the video exists and is
 * appropriate. The embed URL must use the privacy-enhanced domain:
 * https://www.youtube-nocookie.com/embed/<id>
 * Fill every field below (Hebrew text only) when adding an entry.
 */
export interface ExternalVideoEntry {
  id: string;
  embedUrl: string;
  title: string;
  description: string;
  seriesId: string;
  audience: 'kids' | 'parents';
  track: 'stage-a' | 'stage-b' | 'general';
  icon: string;
  durationSeconds: number;
  takeaways: string[];
  transcript: string;
  practiceQuizIds: string[];
  quizQuestionIds: string[];
}

export const externalVideos: ExternalVideoEntry[] = [];
