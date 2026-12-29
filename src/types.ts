import type { ContentSet, TopicId, TrackId } from './config/exam';
import type { DifficultyFeatures } from './config/difficulty';

export type Difficulty = 1 | 2 | 3;

export type ShapeKind =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'pentagon'
  | 'diamond'
  | 'hexagon'
  | 'arrow'
  | 'heart'
  | 'moon'
  | 'segment';

export type FillStyle = 'solid' | 'outline' | 'hatch' | 'dots' | 'cross';

export interface Shape {
  kind: ShapeKind;
  fill?: FillStyle;
  color?: string;
  /** relative size, 0.4 - 1 */
  scale?: number;
  /** rotation in degrees */
  rotation?: number;
  /** mirror horizontally */
  mirrored?: boolean;
  /** offset inside the cell, in cell units (-0.5..0.5) */
  dx?: number;
  /** offset inside the cell, in cell units (-0.5..0.5) */
  dy?: number;
}

export interface FigureCell {
  shapes: Shape[];
  /** render a big question mark instead of shapes */
  question?: boolean;
  /** render a plus sign (used in some patterns) */
  plus?: boolean;
}

export interface FigureSpec {
  rows: number;
  cols: number;
  cells: FigureCell[];
  cellSize?: number;
  /** draw grid lines between cells */
  showGrid?: boolean;
}

export interface Option {
  text?: string;
  figure?: FigureSpec;
}

export interface Passage {
  id: string;
  title: string;
  text: string;
}

export interface Question {
  id: string;
  topicId: TopicId;
  track: TrackId;
  /** §56.1: content set ('karni' | 'gifted') — the library filter field. */
  contentTrack?: ContentSet;
  /** §62.2: provisional Gifted chapter id (Gifted set only). */
  chapterId?: string;
  difficulty: Difficulty;
  stem: string;
  passageId?: string;
  figure?: FigureSpec;
  options: Option[];
  correctIndex: number;
  explanation: string;
  /** Stored relation label for label-checked families (verbal, sentences, reading). */
  relationLabel?: string;
  /** §36 measured difficulty score (1–10), computed from measurable features. */
  difficultyScore?: number;
  /** §36 the features that produced difficultyScore. */
  difficultyFeatures?: DifficultyFeatures;
  /** §41 removed by owner rule (English content): kept in source, hidden everywhere. */
  removedByOwnerRule?: boolean;
  /** §48 labeled common-mistake distractor (index into options), when present. */
  mistakeDistractorIndex?: number;
  /** §48 human-readable label of that mistake, named by the explanation. */
  mistakeLabel?: string;
}

export type QuizKind = 'review' | 'exam';

export interface Quiz {
  id: string;
  kind: QuizKind;
  track: TrackId;
  /** §56.1: content set ('karni' | 'gifted') — the library filter field. */
  contentTrack?: ContentSet;
  /** §62.2: provisional Gifted chapter id (Gifted sheets are single-chapter). */
  chapterId?: string;
  title: string;
  description: string;
  topicIds: TopicId[];
  questionIds: string[];
  timeLimitMinutes?: number;
  estimatedMinutes: number;
  level?: Difficulty;
  /** optional short heading grouping passages/questions inside a quiz */
  groups?: { passageId?: string; topicId: TopicId; title?: string; questionIds: string[] }[];
}

export interface ContentBundle {
  passages: Passage[];
  questions: Question[];
  quizzes: Quiz[];
}
