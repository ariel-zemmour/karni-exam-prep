import type { Difficulty } from '../types';
import type { TopicId, TrackId } from './exam';

/**
 * §27/§31 age groups and their content mapping. The dropdown values
 * are exactly: 7-8, 9, 10, 11, 12, 13, 14. Every mapping is also
 * listed under Assumptions in the README until the owner approves it.
 */
export const AGE_GROUPS = ['7-8', '9', '10', '11', '12', '13', '14'] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

export interface AgeMapping {
  ageGroup: AgeGroup;
  /** Tracks whose sheets/exams belong to this age group. */
  tracks: TrackId[];
  /** Generator difficulty band used for the group's own sheets. */
  difficulties: Difficulty[];
  /** Chapters (topics) included for this age group. */
  chapters: TopicId[];
  includeEnglish: boolean;
}

const QUANTITATIVE: TopicId[] = ['arithmetic', 'wordproblems', 'series'];
const VERBAL: TopicId[] = ['verbal', 'sentences', 'logic'];
const FIGURAL: TopicId[] = ['figures'];
const MECHANICS: TopicId[] = ['mechanics'];

export const AGE_MAPPINGS: AgeMapping[] = [
  {
    ageGroup: '7-8',
    tracks: ['stage-a'],
    difficulties: [1],
    chapters: ['reading', 'arithmetic'],
    includeEnglish: false,
  },
  {
    // §31.3: stage A content plus stage B verbal/figural chapters, difficulty 1.
    ageGroup: '9',
    tracks: ['stage-a', 'stage-b'],
    difficulties: [1],
    chapters: ['reading', 'arithmetic', 'verbal', 'sentences', 'logic', 'figures'],
    includeEnglish: false,
  },
  {
    ageGroup: '10',
    tracks: ['stage-b'],
    difficulties: [1, 2],
    chapters: [...QUANTITATIVE, ...VERBAL, ...FIGURAL, ...MECHANICS],
    includeEnglish: false,
  },
  {
    ageGroup: '11',
    tracks: ['stage-b'],
    difficulties: [1, 2],
    chapters: [...QUANTITATIVE, ...VERBAL, ...FIGURAL, ...MECHANICS],
    includeEnglish: false,
  },
  {
    ageGroup: '12',
    tracks: ['grades-7-9'],
    difficulties: [2, 3],
    chapters: [...QUANTITATIVE, ...VERBAL, ...FIGURAL, ...MECHANICS],
    includeEnglish: false,
  },
  {
    ageGroup: '13',
    tracks: ['grades-7-9'],
    difficulties: [2, 3],
    chapters: [...QUANTITATIVE, ...VERBAL, ...FIGURAL, ...MECHANICS],
    includeEnglish: false,
  },
  {
    // §41: no English chapter at any age; age 14 uses the grades-7-9
    // track at difficulty 3.
    ageGroup: '14',
    tracks: ['grades-7-9'],
    difficulties: [3],
    chapters: [...QUANTITATIVE, ...VERBAL, ...FIGURAL, ...MECHANICS],
    includeEnglish: false,
  },
];

export function getAgeMapping(ageGroup: string): AgeMapping | undefined {
  return AGE_MAPPINGS.find((m) => m.ageGroup === ageGroup);
}
