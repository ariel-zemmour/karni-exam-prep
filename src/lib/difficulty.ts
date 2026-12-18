import {
  DIFFICULTY_WEIGHTS,
  levelForAverage,
  levelForScore,
  scoreFromFeatures,
} from '../config/difficulty';
import type {
  DifficultyFeatures,
  DifficultyLevel,
  DifficultyWeights,
} from '../config/difficulty';
import type { FigureSpec, Option, Passage, Question, Quiz } from '../types';

/**
 * §36 measurable difficulty features, extracted from the question
 * itself (stem structure, numbers, options, figure) — never from the
 * generator's intended difficulty. The weights and formula live in
 * src/config/difficulty.ts.
 */

const CONDITION_MARKERS = ['אם', 'רק', 'לפחות', 'בדיוק', 'בין', 'כל', 'אף', 'שווה'];

const OPERATION_VERB_ROOTS = [
  'קנ',
  'מכר',
  'הוסיפ',
  'נתנ',
  'קיבל',
  'שילמ',
  'חילק',
  'הוציא',
  'נשאר',
  'הרוויח',
];

function tokenize(text: string): string[] {
  return text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function numbersIn(text: string): { value: number; digits: number }[] {
  const matches = text.match(/-?\d+(?:[.,]\d+)?/g) ?? [];
  return matches.map((raw) => {
    const normalized = raw.replace(',', '.');
    const digits = normalized.replace('-', '').replace('.', '').length;
    return { value: Number.parseFloat(normalized), digits };
  });
}

function countMarkerConditions(stem: string): number {
  const tokens = tokenize(stem);
  let count = 0;
  for (const marker of CONDITION_MARKERS) {
    count += tokens.filter((t) => t === marker).length;
  }
  // Multi-word comparative phrases.
  count += (stem.match(/יותר מ|פחות מ|גדול מ|קטן מ/g) ?? []).length > 0
    ? (stem.match(/יותר מ|פחות מ|גדול מ|קטן מ/g) ?? []).length
    : 0;
  return count;
}

function parseNumericOption(option: Option): number | null {
  if (option.text === undefined) return null;
  const text = option.text.trim().replace(/%$/, '').replace(',', '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(text)) return null;
  return Number.parseFloat(text);
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) if (b.has(token)) intersection += 1;
  return intersection / (a.size + b.size - intersection);
}

/** Number of distractors close to the correct answer (0–3). */
export function countCloseDistractors(question: Question): number {
  const correct = question.options[question.correctIndex];
  if (!correct) return 0;
  const correctNumber = parseNumericOption(correct);
  const numericValues = question.options.map(parseNumericOption);
  if (correctNumber !== null && numericValues.filter((v) => v !== null).length >= 3) {
    let close = 0;
    question.options.forEach((_option, index) => {
      if (index === question.correctIndex) return;
      const value = numericValues[index];
      if (value === null) return;
      const diff = Math.abs(value - correctNumber);
      const tolerance = Math.max(2, Math.abs(correctNumber) * 0.1);
      if (diff <= tolerance) close += 1;
    });
    return Math.min(3, close);
  }
  if (correct.figure) {
    const correctCells = correct.figure.cells.length;
    let close = 0;
    question.options.forEach((option, index) => {
      if (index === question.correctIndex || !option.figure) return;
      if (option.figure.cells.length === correctCells) close += 1;
    });
    return Math.min(3, close);
  }
  if (correct.text !== undefined) {
    const correctTokens = new Set(tokenize(correct.text));
    let close = 0;
    question.options.forEach((option, index) => {
      if (index === question.correctIndex || option.text === undefined) return;
      if (jaccard(correctTokens, new Set(tokenize(option.text))) >= 0.5) close += 1;
    });
    return Math.min(3, close);
  }
  return 0;
}

/** Measurable rule count of a figure: row rule + column rule + fill variation. */
export function figureRuleCount(figure: FigureSpec): number {
  let rules = 0;
  if (figure.rows > 1) rules += 1;
  if (figure.cols > 1) rules += 1;
  if (rules === 0) rules = 1;
  const fills = new Set<string>();
  for (const cell of figure.cells) {
    for (const shape of cell.shapes) fills.add(shape.fill ?? 'none');
  }
  if (fills.size > 1) rules += 1;
  return Math.max(1, rules);
}

function isMatrix(figure: FigureSpec): boolean {
  return figure.rows > 1 && figure.cols > 1 && figure.cells.some((c) => c.question);
}

function estimateSeriesSteps(numbers: number[]): number {
  if (numbers.length < 3) return 1;
  const diffs = numbers.slice(1).map((n, i) => n - numbers[i]);
  if (diffs.every((d) => d === diffs[0])) return 1;
  return 2;
}

function estimateSteps(question: Question, conditions: number): number {
  const stem = question.stem;
  const numbers = numbersIn(stem).map((n) => n.value);
  if (question.figure && isMatrix(question.figure)) {
    return figureRuleCount(question.figure);
  }
  if (/ממוצע/.test(stem)) return Math.max(2, numbers.length);
  if (question.topicId === 'series') return estimateSeriesSteps(numbers);
  if (question.topicId === 'wordproblems') {
    const verbs = OPERATION_VERB_ROOTS.filter((root) => stem.includes(root)).length;
    const steps =
      1 + (numbers.length >= 3 ? 1 : 0) + (verbs >= 2 ? 1 : 0) + (numbers.length >= 4 ? 1 : 0);
    return Math.min(4, Math.max(1, steps));
  }
  if (question.topicId === 'logic') return Math.min(4, Math.max(1, conditions));
  if (question.topicId === 'mechanics') return 2;
  const operatorCount = (stem.match(/[+×÷*\/()]|-/g) ?? []).filter((op) => op !== '-').length;
  const hasExpression = /כמה זה/.test(stem) || /\d\s*[×÷+\-*\/]\s*\d/.test(stem);
  if (hasExpression) return Math.max(1, operatorCount);
  if (question.topicId === 'verbal' && /[:]{1,2}|כמו/.test(stem)) return 2;
  return 1;
}

/** Extract the §36.2 measurable features from a question (and its passage, if any). */
export function extractFeatures(question: Question, passage?: Passage): DifficultyFeatures {
  const stem = question.stem;
  const stemNumbers = numbersIn(stem);
  const correctValue = parseNumericOption(question.options[question.correctIndex] ?? {});
  const answerDigits =
    correctValue === null
      ? 1
      : String(Math.abs(Math.trunc(correctValue))).length;
  const digits = Math.max(
    1,
    ...stemNumbers.map((n) => n.digits),
    answerDigits,
  );

  let conditions = countMarkerConditions(stem);
  if (question.topicId === 'wordproblems' || question.topicId === 'logic') {
    conditions += Math.min(3, Math.max(0, stemNumbers.length - 1));
  }

  const rules = question.figure ? figureRuleCount(question.figure) : 0;

  return {
    steps: estimateSteps(question, conditions),
    digits,
    conditions,
    closeDistractors: countCloseDistractors(question),
    readingWords:
      tokenize(stem).length + (passage ? tokenize(passage.text).length : 0),
    figureRules: Math.max(0, rules - 1),
  };
}

export interface ScoredQuestion {
  score: number;
  level: DifficultyLevel;
  features: DifficultyFeatures;
}

export function scoreQuestion(
  question: Question,
  passage?: Passage,
  weights: DifficultyWeights = DIFFICULTY_WEIGHTS,
): ScoredQuestion {
  const features = extractFeatures(question, passage);
  const score = scoreFromFeatures(features, weights);
  return { score, level: levelForScore(score), features };
}

/** Average score of a quiz's questions (passage lookup supplied by caller). */
export function quizAverageScore(
  quiz: Quiz,
  byId: Map<string, Question>,
  passageById?: Map<string, Passage>,
  weights: DifficultyWeights = DIFFICULTY_WEIGHTS,
): number {
  const scores = quiz.questionIds.map((id) => {
    const q = byId.get(id);
    if (!q) return 5;
    if (typeof q.difficultyScore === 'number' && weights === DIFFICULTY_WEIGHTS) {
      return q.difficultyScore;
    }
    return scoreQuestion(q, q.passageId ? passageById?.get(q.passageId) : undefined, weights)
      .score;
  });
  return scores.length === 0 ? 0 : scores.reduce((a, b) => a + b, 0) / scores.length;
}

export function quizComputedLevel(
  quiz: Quiz,
  byId: Map<string, Question>,
  passageById?: Map<string, Passage>,
  weights: DifficultyWeights = DIFFICULTY_WEIGHTS,
): DifficultyLevel {
  return levelForAverage(quizAverageScore(quiz, byId, passageById, weights));
}

export interface DifficultySwap {
  quizId: string;
  oldQuestionId: string;
  newQuestionId: string;
  oldScore: number;
  newScore: number;
}

export interface DifficultyReportInput {
  questions: Question[];
  quizzes: Quiz[];
  swaps: DifficultySwap[];
  passageById?: Map<string, Passage>;
  weights?: DifficultyWeights;
  /** The level the sheet was originally authored for (from its id number). */
  targetLevelFor?: (quiz: Quiz) => DifficultyLevel | undefined;
}

/**
 * §36.4 audit report: every question whose computed level does not
 * match its sheet's level, every relabeled sheet, and every swap.
 */
export function buildDifficultyReport(input: DifficultyReportInput): string {
  const weights = input.weights ?? DIFFICULTY_WEIGHTS;
  const byId = new Map(input.questions.map((q) => [q.id, q]));
  const lines: string[] = [];
  lines.push('# Difficulty audit (§36)');
  lines.push('');
  lines.push(`Weights: ${JSON.stringify(weights)}`);
  lines.push('Bands: level 1 = score 1–3, level 2 = score 4–6, level 3 = score 7–10. Sheet level = band of average score.');
  lines.push('');

  const reviewQuizzes = input.quizzes.filter((q) => q.kind === 'review');
  lines.push('## Sheets');
  lines.push('');
  const relabeled: string[] = [];
  for (const quiz of reviewQuizzes) {
    const average = quizAverageScore(quiz, byId, input.passageById, weights);
    const computed = levelForAverage(average);
    const target = input.targetLevelFor?.(quiz);
    const highCount = quiz.questionIds.filter((id) => {
      const q = byId.get(id);
      const score = q
        ? scoreQuestion(q, q.passageId ? input.passageById?.get(q.passageId) : undefined, weights)
            .score
        : 0;
      return score >= 7;
    }).length;
    const highPct = quiz.questionIds.length
      ? Math.round((highCount / quiz.questionIds.length) * 100)
      : 0;
    lines.push(
      `- ${quiz.id}: computed level ${computed} (average ${average.toFixed(2)}), label ${quiz.level ?? '—'}, score ≥7: ${highPct}%` +
        (target !== undefined && target !== computed
          ? ` — RELABELED from target level ${target}`
          : ''),
    );
    if (target !== undefined && target !== computed) relabeled.push(quiz.id);
  }
  lines.push('');
  lines.push('## Questions whose score band does not match their sheet level');
  lines.push('');
  let mismatchCount = 0;
  for (const quiz of reviewQuizzes) {
    const sheetLevel = quiz.level ?? levelForAverage(quizAverageScore(quiz, byId, input.passageById, weights));
    for (const qid of quiz.questionIds) {
      const q = byId.get(qid);
      if (!q) continue;
      const scored = scoreQuestion(
        q,
        q.passageId ? input.passageById?.get(q.passageId) : undefined,
        weights,
      );
      if (scored.level !== sheetLevel) {
        mismatchCount += 1;
        lines.push(
          `- ${quiz.id} / ${q.id}: score ${scored.score} (level ${scored.level}) in sheet level ${sheetLevel} — "${q.stem.slice(0, 60)}"`,
        );
      }
    }
  }
  if (mismatchCount === 0) lines.push('- none');
  lines.push('');
  lines.push('## Relabeled sheets');
  lines.push('');
  if (relabeled.length === 0) lines.push('- none');
  for (const id of relabeled) lines.push(`- ${id}`);
  lines.push('');
  lines.push('## Replacements (easy questions removed from challenging sheets)');
  lines.push('');
  if (input.swaps.length === 0) lines.push('- none');
  for (const swap of input.swaps) {
    lines.push(
      `- ${swap.quizId}: ${swap.oldQuestionId} (score ${swap.oldScore}) → ${swap.newQuestionId} (score ${swap.newScore})`,
    );
  }
  lines.push('');
  return lines.join('\n');
}
