import type { TopicId } from '../config/exam';
import { he } from '../i18n/he';

export type DomainId = 'quantitative' | 'verbal' | 'figural';

const TOPIC_DOMAIN: Record<TopicId, DomainId> = {
  arithmetic: 'quantitative',
  wordproblems: 'quantitative',
  series: 'quantitative',
  mechanics: 'quantitative',
  verbal: 'verbal',
  sentences: 'verbal',
  logic: 'verbal',
  reading: 'verbal',
  english: 'verbal',
  figures: 'figural',
};

export function domainOfTopic(topicId: TopicId): DomainId {
  return TOPIC_DOMAIN[topicId];
}

export function domainLabel(domain: DomainId): string {
  if (domain === 'quantitative') return he.domains.quantitative;
  if (domain === 'verbal') return he.domains.verbal;
  return he.domains.figural;
}

export function domainOfTopicLabel(topicId: TopicId): string {
  return domainLabel(domainOfTopic(topicId));
}

export interface DomainCount {
  correct: number;
  total: number;
}

export function computeDomainBreakdown(
  questions: { id: string; topicId: TopicId; correctIndex: number }[],
  answers: Record<string, number>,
): Record<DomainId, DomainCount> {
  const result: Record<DomainId, DomainCount> = {
    quantitative: { correct: 0, total: 0 },
    verbal: { correct: 0, total: 0 },
    figural: { correct: 0, total: 0 },
  };
  for (const question of questions) {
    const domain = domainOfTopic(question.topicId);
    result[domain].total += 1;
    if (answers[question.id] === question.correctIndex) result[domain].correct += 1;
  }
  return result;
}
