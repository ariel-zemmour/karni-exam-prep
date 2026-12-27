import { examConfig } from '../config/exam';
import type { TrackId, TopicId } from '../config/exam';
import {
  generateArithmetic,
  generateEnglish,
  generateFigureQuestion,
  generateLogic,
  generateMechanics,
  generateSeries,
  generateTwoStepArithmetic,
  generateVariables,
  generateVerbal,
  generateWordProblem,
} from '../lib/generators';
import type { RawQuestion } from '../lib/generators';
import { makeRng } from '../lib/rng';
import type { Rng } from '../lib/rng';
import {
  generateReadingPassage,
  generateSentence,
  generateSentenceExtra,
  generateVerbalGifted,
} from '../lib/textGenerators';
import {
  auditQuestion,
  isMalformedPlaceholderEquation,
  placeholderReadingMatchesOption,
} from '../lib/audit';
import { levelForAverage } from '../config/difficulty';
import { scoreQuestion } from '../lib/difficulty';
import type { DifficultySwap } from '../lib/difficulty';
import type { Difficulty, Passage, Question, Quiz } from '../types';
import { readingStories } from './reading';
import type { ReadingStory } from './reading';

export interface QuizGroup {
  passageId?: string;
  topicId: TopicId;
  title?: string;
  questionIds: string[];
}

function dedupeKey(raw: RawQuestion, passageId: string | undefined): string {
  if (raw.figure) {
    // Order-independent: option order changes during correctIndex rebalancing,
    // so identity is the sorted option set plus the correct option itself.
    const sigs = raw.options.map((o) =>
      o.text !== undefined ? `t:${o.text}` : `f:${JSON.stringify(o.figure)}`,
    );
    const sorted = [...sigs].sort().join('|');
    return `fig:${raw.topicId}|${raw.stem}|${JSON.stringify(raw.figure)}|${sorted}|correct:${sigs[raw.correctIndex]}`;
  }
  if (passageId) return `pass:${passageId}|${raw.stem}`;
  return `text:${raw.topicId}|${raw.stem}`;
}

function hasValidOptions(raw: RawQuestion): boolean {
  if (raw.options.length !== 4) return false;
  const sigs = raw.options.map((o) =>
    o.text !== undefined ? `t:${o.text}` : `f:${JSON.stringify(o.figure)}`,
  );
  const distinct = new Set(sigs).size;
  const hasFigureOptions = raw.options.some((o) => o.figure !== undefined);
  // Odd-one-out figure questions legitimately show three identical shapes.
  return hasFigureOptions ? distinct >= 2 : distinct === 4;
}

function generateForTopic(rng: Rng, topicId: TopicId, difficulty: Difficulty): RawQuestion {
  switch (topicId) {
    case 'arithmetic':
      return generateArithmetic(rng, difficulty);
    case 'wordproblems':
      return generateWordProblem(rng, difficulty);
    case 'series':
      return generateSeries(rng, difficulty);
    case 'figures':
      return generateFigureQuestion(rng, difficulty);
    case 'verbal':
      return generateVerbal(rng, difficulty);
    case 'sentences':
      return generateSentence(rng, difficulty);
    case 'logic':
      return generateLogic(rng, difficulty);
    case 'mechanics':
      return generateMechanics(rng, difficulty);
    case 'english':
      return generateEnglish(rng, difficulty);
    case 'reading':
      // Reading questions are added via passages (hand stories / generated passages).
      return generateArithmetic(rng, difficulty);
  }
}

/** Difficulty plan for a level sheet: level 1 mostly easy, 2 mixed, 3 mostly hard. */
function planForLevel(rng: Rng, level: Difficulty, count: number): Difficulty[] {
  const out: Difficulty[] = [];
  for (let i = 0; i < count; i += 1) {
    const r = rng.next();
    if (level === 1) out.push(r < 0.8 ? 1 : 2);
    else if (level === 2) out.push(r < 0.3 ? 1 : r < 0.8 ? 2 : 3);
    else out.push(r < 0.2 ? 2 : 3);
  }
  return out;
}

/** Exam chapter plan: starts easy and rises inside the chapter. */
function planRising(count: number): Difficulty[] {
  const out: Difficulty[] = [];
  for (let i = 0; i < count; i += 1) {
    const ratio = count === 0 ? 0 : i / count;
    out.push(ratio < 0.35 ? 1 : ratio < 0.7 ? 2 : 3);
  }
  return out;
}

interface Segment {
  passageId?: string;
  topicId: TopicId;
  title?: string;
  questions: Question[];
}

export function buildContent(): {
  passages: Passage[];
  questions: Question[];
  quizzes: Quiz[];
  flaggedIds: Set<string>;
  difficultySwaps: DifficultySwap[];
  removedEnglishIds: Set<string>;
  /** §51: items hidden from ages 12–14 exams (kept in bank), with reason. */
  section51Hidden: { oldQuestionId: string; newQuestionId: string; reason: string }[];
} {
  const rng = makeRng('karni-content-v1');
  const passages: Passage[] = [];
  const questions: Question[] = [];
  const quizzes: Quiz[] = [];
  const usedKeys = new Set<string>();
  const usedPassageTexts = new Set<string>();
  let questionCounter = 0;
  let passageCounter = 0;

  function accept(
    raw: RawQuestion,
    track: TrackId,
    passageId: string | undefined,
  ): Question | null {
    if (!hasValidOptions(raw)) return null;
    if (raw.correctIndex < 0 || raw.correctIndex > 3) return null;
    const key = dedupeKey(raw, passageId);
    if (usedKeys.has(key)) return null;
    usedKeys.add(key);
    questionCounter += 1;
    const question: Question = {
      id: `q-${questionCounter}`,
      topicId: raw.topicId,
      track,
      difficulty: raw.difficulty,
      stem: raw.stem,
      passageId,
      figure: raw.figure,
      options: raw.options.map((o) => ({ text: o.text, figure: o.figure })),
      correctIndex: raw.correctIndex,
      explanation: raw.explanation,
      relationLabel:
        raw.relationLabel ?? (raw.topicId === 'reading' ? 'הבנת הנקרא' : undefined),
      mistakeDistractorIndex: raw.mistakeDistractorIndex,
      mistakeLabel: raw.mistakeLabel,
    };
    questions.push(question);
    return question;
  }

  function genOne(topicId: TopicId, difficulty: Difficulty, track: TrackId): Question {
    for (let attempt = 0; attempt < 1200; attempt += 1) {
      const raw = generateForTopic(rng, topicId, difficulty);
      const accepted = accept(raw, track, undefined);
      if (accepted) return accepted;
    }
    throw new Error(`Could not generate a unique ${topicId} question at difficulty ${difficulty}`);
  }

  function genByPlan(
    topicId: TopicId,
    plan: Difficulty[],
    track: TrackId,
  ): Question[] {
    return plan.map((d) => genOne(topicId, d, track));
  }

  function addGeneratedPassage(difficulty: Difficulty, track: TrackId): Segment {
    for (let attempt = 0; attempt < 600; attempt += 1) {
      const generated = generateReadingPassage(rng, difficulty);
      if (usedPassageTexts.has(generated.text)) continue;
      passageCounter += 1;
      const passageId = `p-gen-${passageCounter}`;
      const trialKeys = generated.questions.map((q) => dedupeKey(q, passageId));
      if (new Set(trialKeys).size !== trialKeys.length) continue;
      if (trialKeys.some((k) => usedKeys.has(k))) continue;
      if (!generated.questions.every(hasValidOptions)) continue;
      usedPassageTexts.add(generated.text);
      passages.push({ id: passageId, title: generated.title, text: generated.text });
      const qs: Question[] = [];
      for (const raw of generated.questions) {
        const accepted = accept(raw, track, passageId);
        if (!accepted) throw new Error('Generated reading question was rejected unexpectedly');
        qs.push(accepted);
      }
      return { passageId, topicId: 'reading', questions: qs };
    }
    throw new Error('Could not generate a unique reading passage');
  }

  function addHandStory(story: ReadingStory, track: TrackId): Segment {
    const passageId = `p-${story.id}`;
    passages.push({ id: passageId, title: story.title, text: story.text });
    usedPassageTexts.add(story.text);
    const qs: Question[] = [];
    for (const def of story.questions) {
      const order = rng.shuffle(def.options.map((_, i) => i));
      const raw: RawQuestion = {
        topicId: 'reading',
        difficulty: story.difficulty,
        stem: def.stem,
        options: order.map((i) => ({ text: def.options[i] })),
        correctIndex: order.indexOf(def.correct),
        explanation: def.explanation,
      };
      const accepted = accept(raw, track, passageId);
      if (!accepted) throw new Error(`Hand story question was rejected: ${story.id}`);
      qs.push(accepted);
    }
    return { passageId, topicId: 'reading', title: story.title, questions: qs };
  }

  function addQuiz(params: {
    id: string;
    kind: 'review' | 'exam';
    track: TrackId;
    title: string;
    description: string;
    level?: Difficulty;
    estimatedMinutes: number;
    timeLimitMinutes?: number;
    segments: Segment[];
  }): Quiz {
    const groups: QuizGroup[] = params.segments.map((s) => ({
      passageId: s.passageId,
      topicId: s.topicId,
      title: s.title,
      questionIds: s.questions.map((q) => q.id),
    }));
    const topicIds = [...new Set(params.segments.map((s) => s.topicId))];
    const quiz: Quiz = {
      id: params.id,
      kind: params.kind,
      track: params.track,
      title: params.title,
      description: params.description,
      topicIds,
      questionIds: params.segments.flatMap((s) => s.questions.map((q) => q.id)),
      estimatedMinutes: params.estimatedMinutes,
      timeLimitMinutes: params.timeLimitMinutes,
      level: params.level,
      groups,
    };
    quizzes.push(quiz);
    return quiz;
  }

  // ---- Exams: stage A (3 x 100): 40 reading (hand passages first, generated fill the rest) + 60 arithmetic ----
  let storyOffset = 0;
  for (let exam = 0; exam < 3; exam += 1) {
    const segments: Segment[] = [];
    const handCount = exam === 2 ? 2 : 3;
    const stories = readingStories.slice(storyOffset, storyOffset + handCount);
    storyOffset += handCount;
    for (const story of stories) segments.push(addHandStory(story, 'stage-a'));
    const generatedDifficulty = (exam + 1) as Difficulty;
    const generatedCount = (40 - handCount * 10) / 5;
    for (let g = 0; g < generatedCount; g += 1) segments.push(addGeneratedPassage(generatedDifficulty, 'stage-a'));
    const arithPlan = planRising(60);
    segments.push({ topicId: 'arithmetic', questions: genByPlan('arithmetic', arithPlan, 'stage-a') });
    addQuiz({
      id: `exam-a-${exam + 1}`,
      kind: 'exam',
      track: 'stage-a',
      title: `מבחן קריאה ומתמטיקה ${exam + 1}`,
      description: 'הדמיית מבחן כניסה: הבנת הנקרא ברמה גבוהה ומתמטיקה של כיתות ה׳–ו׳.',
      estimatedMinutes: examConfig.defaultExamMinutes,
      timeLimitMinutes: examConfig.defaultExamMinutes,
      segments,
    });
  }

  // ---- Exams: stage B (3 x 100): 5 chapters x 20 ----
  const stageBTopics: TopicId[] = ['verbal', 'sentences', 'wordproblems', 'series', 'figures'];
  for (let exam = 0; exam < 3; exam += 1) {
    const segments: Segment[] = stageBTopics.map((topicId) => ({
      topicId,
      questions: genByPlan(topicId, planRising(20), 'stage-b'),
    }));
    addQuiz({
      id: `exam-b-${exam + 1}`,
      kind: 'exam',
      track: 'stage-b',
      title: `מבחן חשיבה מתקדם ${exam + 1}`,
      description: 'הדמיית מבחן כניסה לחטיבה: חמישה פרקי חשיבה ברמת כיתה ו׳.',
      estimatedMinutes: examConfig.defaultExamMinutes,
      timeLimitMinutes: examConfig.defaultExamMinutes,
      segments,
    });
  }

  // ---- Combined review sheets (18 x 15): quantitative 6 + verbal 6 + figural 3 ----
  // Sheets 1-6 קל, 7-12 בינוני, 13-18 מאתגר. Every sheet mixes all three
  // domains, mirroring the official daily practice structure.
  for (let sheetNumber = 1; sheetNumber <= 18; sheetNumber += 1) {
    const level = (sheetNumber <= 6 ? 1 : sheetNumber <= 12 ? 2 : 3) as Difficulty;
    const segments: Segment[] = [];
    // Quantitative (6): arithmetic x2, word problems x2, series x2.
    segments.push({
      topicId: 'arithmetic',
      questions: genByPlan('arithmetic', planForLevel(rng, level, 2), 'stage-a'),
    });
    segments.push({
      topicId: 'wordproblems',
      questions: genByPlan('wordproblems', planForLevel(rng, level, 2), 'stage-b'),
    });
    segments.push({
      topicId: 'series',
      questions: genByPlan('series', planForLevel(rng, level, 2), 'stage-b'),
    });
    // Verbal (6): every third sheet carries a reading passage (5) + 1 verbal;
    // the others mix verbal x3, sentences x2 and logic x1.
    if (sheetNumber % 3 === 0) {
      segments.push(addGeneratedPassage(level, 'stage-a'));
      segments.push({
        topicId: 'verbal',
        questions: genByPlan('verbal', planForLevel(rng, level, 1), 'stage-b'),
      });
    } else {
      segments.push({
        topicId: 'verbal',
        questions: genByPlan('verbal', planForLevel(rng, level, 1), 'stage-b'),
      });
      segments.push({
        topicId: 'sentences',
        questions: genByPlan('sentences', planForLevel(rng, level, 2), 'stage-b'),
      });
      segments.push({
        topicId: 'logic',
        questions: genByPlan('logic', planForLevel(rng, level, 1), 'stage-b'),
      });
      segments.push({
        topicId: 'verbal',
        questions: genByPlan('verbal', planForLevel(rng, level, 2), 'stage-b'),
      });
    }
    // Figural (3).
    segments.push({
      topicId: 'figures',
      questions: genByPlan('figures', planForLevel(rng, level, 3), 'stage-b'),
    });
    addQuiz({
      id: `sheet-combined-${sheetNumber}`,
      kind: 'review',
      track: 'stage-b',
      title: `דף חזרה ${sheetNumber}`,
      description: 'תרגול משולב בכל תחומי המבחן: כמותי, מילולי וצורני.',
      level,
      estimatedMinutes: level === 1 ? 12 : level === 2 ? 15 : 18,
      segments,
    });
  }

  // ---- §31 age-mapped pools (appended after the original generation so
  // the existing question sequence/ids are unchanged) ----
  const planRising23 = (count: number): Difficulty[] =>
    Array.from({ length: count }, (_, i) => (count === 0 || i / count < 0.35 ? 2 : 3) as Difficulty);
  const filled = (d: Difficulty, count: number): Difficulty[] => Array.from({ length: count }, () => d);
  // §31 pools use the extra sentence frames (the original pool is
  // exhausted); everything else reuses the standard generators.
  const genSentencesExtra = (plan: Difficulty[], track: TrackId): Question[] =>
    plan.map((d) => {
      for (let attempt = 0; attempt < 2000; attempt += 1) {
        const accepted = accept(generateSentenceExtra(rng, d), track, undefined);
        if (accepted) return accepted;
      }
      throw new Error('Could not generate a unique extra sentence question');
    });
  // §31 arithmetic segments mix the standard generator with variable
  // equations (generateVariables), keeping the shared generateArithmetic
  // sequence — and therefore the pre-existing bank — untouched.
  const genArithmetic31 = (plan: Difficulty[], track: TrackId): Question[] =>
    plan.map((d, index) => {
      // Every third arithmetic item is a variable equation (deterministic
      // mix, so variable items are guaranteed present in each segment).
      if (index % 3 === 0) {
        for (let attempt = 0; attempt < 2000; attempt += 1) {
          const accepted = accept(generateVariables(rng, d), track, undefined);
          if (accepted) return accepted;
        }
        throw new Error('Could not generate a unique variable equation');
      }
      return genOne('arithmetic', d, track);
    });

  // Stage A sheets (ages 7–8, and part of age 9): reading + arithmetic.
  for (let i = 1; i <= 15; i += 1) {
    addQuiz({
      id: `sheet-stage-a-${i}`,
      kind: 'review',
      track: 'stage-a',
      title: `דף תרגול א ${i}`,
      description: 'הבנת הנקרא וחשבון לכיתות ב׳–ג׳.',
      level: 1,
      estimatedMinutes: 12,
      segments: [
        addGeneratedPassage(1, 'stage-a'),
        { topicId: 'arithmetic', questions: genArithmetic31(filled(1, 6), 'stage-a') },
        { topicId: 'figures', questions: genByPlan('figures', filled(1, 4), 'stage-a') },
      ],
    });
  }

  // Grades 7–9 sheets (ages 12–13): quant + verbal + figural + mechanical.
  for (let i = 1; i <= 15; i += 1) {
    addQuiz({
      id: `sheet-g79-${i}`,
      kind: 'review',
      track: 'grades-7-9',
      title: `דף כניסה לז׳–ט׳ ${i}`,
      description: 'תרגול במבנה מבחן הכניסה לכיתות ז׳–ט׳: כמותי, מילולי, צורני ומכניקה.',
      level: 3,
      estimatedMinutes: 18,
      segments: [
        { topicId: 'arithmetic', questions: genArithmetic31(planForLevel(rng, 3, 3), 'grades-7-9') },
        { topicId: 'wordproblems', questions: genByPlan('wordproblems', planForLevel(rng, 3, 2), 'grades-7-9') },
        { topicId: 'mechanics', questions: genByPlan('mechanics', filled(3, 1), 'grades-7-9') },
        { topicId: 'verbal', questions: genByPlan('verbal', planForLevel(rng, 3, 2), 'grades-7-9') },
        { topicId: 'sentences', questions: genSentencesExtra(planForLevel(rng, 3, 3), 'grades-7-9') },
        { topicId: 'logic', questions: genByPlan('logic', planForLevel(rng, 3, 1), 'grades-7-9') },
        { topicId: 'figures', questions: genByPlan('figures', planForLevel(rng, 3, 3), 'grades-7-9') },
      ],
    });
  }

  // §41.1: the old English items are generated into the bank, marked
  // REMOVED-BY-OWNER-RULE below, and never referenced by any quiz.
  // (They supersede nothing displayed; generation here keeps them because
  // §41.1 says not to delete source data, and §41.4 requires them queued.)
  for (let i = 0; i < 15; i += 1) {
    genByPlan('english', filled(3, 1), 'grades-7-9');
  }
  for (let exam = 0; exam < 3; exam += 1) {
    genByPlan('english', planRising23(20), 'grades-7-9');
  }

  // §41: a second grades-7-9 sheet pool (difficulty 3, the old age-14
  // pool) — same track, no English segment.
  for (let i = 1; i <= 15; i += 1) {
    addQuiz({
      id: `sheet-g79-d3-${i}`,
      kind: 'review',
      track: 'grades-7-9',
      title: `דף כניסה לז׳–ט׳ ${i + 15}`,
      description: 'תרגול במבנה מבחן הכניסה לכיתות ז׳–ט׳: כמותי, מילולי, צורני ומכניקה.',
      level: 3,
      estimatedMinutes: 18,
      segments: [
        { topicId: 'arithmetic', questions: genArithmetic31(filled(3, 2), 'grades-7-9') },
        { topicId: 'wordproblems', questions: genByPlan('wordproblems', filled(3, 2), 'grades-7-9') },
        { topicId: 'series', questions: genByPlan('series', filled(3, 1), 'grades-7-9') },
        { topicId: 'mechanics', questions: genByPlan('mechanics', filled(3, 1), 'grades-7-9') },
        { topicId: 'verbal', questions: genByPlan('verbal', filled(3, 2), 'grades-7-9') },
        { topicId: 'sentences', questions: genSentencesExtra(filled(3, 2), 'grades-7-9') },
        { topicId: 'logic', questions: genByPlan('logic', filled(3, 1), 'grades-7-9') },
        { topicId: 'figures', questions: genByPlan('figures', filled(3, 3), 'grades-7-9') },
      ],
    });
  }

  // Grades 7–9 exams: two pools of three (ages 12–13 and age 14),
  // exactly 100 questions, chapter order from examConfig (§7/§31.3/§41).
  for (const pool of [1, 2] as const) {
    for (let exam = 1; exam <= 3; exam += 1) {
      const segments = examConfig.examComposition['grades-7-9'].map((entry) => {
        const plan = planRising23(entry.count);
        return {
          topicId: entry.topicId,
          questions:
            entry.topicId === 'sentences'
              ? genSentencesExtra(plan, 'grades-7-9')
              : entry.topicId === 'arithmetic'
                ? genArithmetic31(plan, 'grades-7-9')
                : genByPlan(entry.topicId, plan, 'grades-7-9'),
        };
      });
      const examNumber = pool === 1 ? exam : exam + 3;
      addQuiz({
        id: pool === 1 ? `exam-g79-${exam}` : `exam-g79-b-${exam}`,
        kind: 'exam',
        track: 'grades-7-9',
        title: `מבחן כניסה לז׳–ט׳ ${examNumber}`,
        description: 'הדמיית מבחן הכניסה לכיתות ז׳–ט׳ במבנה הפרקים הרשמי.',
        estimatedMinutes: examConfig.defaultExamMinutes,
        timeLimitMinutes: examConfig.defaultExamMinutes,
        segments,
      });
    }
  }

  // ---- §41: English items are REMOVED-BY-OWNER-RULE. They stay in the
  // bank (never deleted, §25/§31.5) but are hidden from every quiz:
  // each English slot is replaced by a same-topic non-English item —
  // by arithmetic (incl. variable equations) for exam/sheet slots.
  const removedEnglishIds = new Set<string>();
  {
    const byId41 = new Map(questions.map((q) => [q.id, q]));
    const isEnglish41 = (q: Question): boolean =>
      q.topicId === 'english' ||
      q.options.some((o) => o.text !== undefined && /[A-Za-z]{2,}/.test(o.text)) ||
      /[A-Za-z]{2,}/.test(q.stem) ||
      /[A-Za-z]{2,}/.test(q.explanation);
    for (const q of questions) {
      if (isEnglish41(q)) {
        removedEnglishIds.add(q.id);
        q.removedByOwnerRule = true;
      }
    }
    if (removedEnglishIds.size > 0) {
      for (const quiz of quizzes) {
        const replacements = new Map<string, string>();
        quiz.questionIds = quiz.questionIds.map((qid) => {
          if (!removedEnglishIds.has(qid)) return qid;
          const old = byId41.get(qid);
          if (!old) return qid;
          let replacement: Question | null = null;
          for (let attempt = 0; attempt < 200 && !replacement; attempt += 1) {
            const candidate = genOne('arithmetic', old.difficulty, old.track);
            if (!isEnglish41(candidate) && auditQuestion(candidate).verdict === 'VALID') {
              replacement = candidate;
              byId41.set(candidate.id, candidate);
            }
          }
          if (!replacement) {
            throw new Error(`§41: could not find a non-English replacement for ${qid} in ${quiz.id}`);
          }
          replacements.set(qid, replacement.id);
          return replacement.id;
        });
        if (quiz.groups) {
          quiz.groups = quiz.groups.map((group) => ({
            ...group,
            questionIds: group.questionIds.map((id) => replacements.get(id) ?? id),
          }));
          quiz.topicIds = [
            ...new Set(
              quiz.groups
                .map((g) => byId41.get(g.questionIds[0] ?? '')?.topicId)
                .filter((t): t is TopicId => Boolean(t)),
            ),
          ];
        }
      }
    }
  }

  // §48 runs AFTER §36 scoring below (it needs difficultyScore). See
  // the §48 block after scoreOf.

  // ---- Global correctIndex rebalance: cycle target positions 0,1,2,3 ----
  // (Offset by one so the distribution cycle starts at position 1.)
  questions.forEach((question, index) => {
    const target = (index + 1) % 4;
    if (question.correctIndex !== target) {
      const correctOption = question.options[question.correctIndex];
      question.options[question.correctIndex] = question.options[target];
      question.options[target] = correctOption;
      question.correctIndex = target;
    }
  });

  // ---- §25: flagged questions stay in the source data but are hidden
  // from the children's library (quizzes) and replaced with VALID ones.
  // Nothing is ever deleted by the audit.
  const flaggedIds = new Set<string>();
  {
    const localPassages = new Map(passages.map((p) => [p.id, p]));
    const byId = new Map(questions.map((q) => [q.id, q]));
    const verdictOf = new Map<string, string>();
    const auditOne = (q: Question): string =>
      auditQuestion(q, q.passageId ? localPassages.get(q.passageId) : undefined).verdict;
    for (const q of questions) {
      const verdict = auditOne(q);
      if (verdict !== 'VALID') {
        verdictByIdSet(verdictOf, q.id, verdict);
        flaggedIds.add(q.id);
        // §34.4: no explanation may be attached to a MALFORMED or
        // UNDERSPECIFIED question (the author writes it at repair).
        if (verdict === 'MALFORMED' || verdict === 'UNDERSPECIFIED') {
          q.explanation = '';
        }
      }
    }
    function verdictByIdSet(map: Map<string, string>, id: string, verdict: string) {
      map.set(id, verdict);
    }
    if (flaggedIds.size > 0) {
      for (const quiz of quizzes) {
        const replacements = new Map<string, string>();
        quiz.questionIds = quiz.questionIds.map((qid) => {
          if (!flaggedIds.has(qid)) return qid;
          const old = byId.get(qid);
          if (!old) return qid;
          let replacement: Question | null = null;
          for (let attempt = 0; attempt < 200 && !replacement; attempt += 1) {
            const candidate = genOne(old.topicId, old.difficulty, old.track);
            if (auditOne(candidate) === 'VALID') {
              replacement = candidate;
              byId.set(candidate.id, candidate);
            }
          }
          if (!replacement) {
            throw new Error(`§25: could not find a VALID replacement for ${qid} in ${quiz.id}`);
          }
          replacements.set(qid, replacement.id);
          return replacement.id;
        });
        if (quiz.groups) {
          quiz.groups = quiz.groups.map((group) => ({
            ...group,
            questionIds: group.questionIds.map((qid) => replacements.get(qid) ?? qid),
          }));
        }
      }
    }
  }

  // ---- §36: difficulty is measured, not typed. Score every question
  // from measurable features; inside challenging (target level 3)
  // sheets, replace level-1-band questions with level-3-band ones
  // (the easy question is no longer presented as challenging); every
  // review sheet's label is then computed from its average score.
  const difficultySwaps: DifficultySwap[] = [];
  const difficultySwaps48: { oldQuestionId: string; newQuestionId: string }[] = [];
  const section51Hidden: { oldQuestionId: string; newQuestionId: string; reason: string }[] = [];
  {
    const passageMap36 = new Map(passages.map((p) => [p.id, p]));
    const byId36 = new Map(questions.map((q) => [q.id, q]));
    const auditOne36 = (q: Question): string =>
      auditQuestion(q, q.passageId ? passageMap36.get(q.passageId) : undefined).verdict;
    const scoreOf = (q: Question): number => {
      const scored = scoreQuestion(
        q,
        q.passageId ? passageMap36.get(q.passageId) : undefined,
      );
      q.difficultyScore = scored.score;
      q.difficultyFeatures = scored.features;
      return scored.score;
    };
    for (const q of questions) scoreOf(q);

    // ---- §48: ages 12–14 exams (grade-7-9 track) plus the §48.5 repair
    // targets (exam-a-*) must use §36 levels 2–3 only, and every
    // arithmetic item must have at least two operations. Slots are
    // replaced same-topic via the exact solver check; CONTRADICTORY
    // originals (e.g. exam-a-1 Q44/Q45) stay in the bank, hidden (§25).
    {
      const countOps48 = (stem: string): number => {
        const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
        if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
        return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
      };
      const inScope48 = (quiz: Quiz): boolean =>
        quiz.kind === 'exam' &&
        (quiz.track === 'grades-7-9' || quiz.id.startsWith('exam-a-'));
      const validWithKey48 = (candidate: Question): boolean => {
        const outcome = auditQuestion(candidate);
        return outcome.verdict === 'VALID' && outcome.validIndices.length === 1;
      };
      for (const quiz of quizzes) {
        if (!inScope48(quiz)) continue;
        const replacements = new Map<string, string>();
        // ---- §51: passage groups whose items are all below level 2 are
        // replaced whole by generated level-2 passages (same chapter,
        // same size), solver-checked with their passage. The hidden
        // originals stay in the bank (§25) and are listed in the repair
        // queue (scripts/auditAnswers.ts).
        if (quiz.groups) {
          const newGroups: NonNullable<Quiz['groups']> = [];
          for (const group of quiz.groups) {
            const groupQuestions = group.questionIds
              .map((id) => byId36.get(id))
              .filter((q): q is NonNullable<typeof q> => Boolean(q));
            const needsGroupRepair51 =
              Boolean(group.passageId) &&
              groupQuestions.length > 0 &&
              groupQuestions.every((q) => q.difficulty < 2);
            if (!needsGroupRepair51) {
              newGroups.push(group);
              continue;
            }
            const size = group.questionIds.length;
            const segments: Segment[] = [];
            let collected = 0;
            for (let attempt = 0; collected < size && attempt < 40; attempt += 1) {
              let seg: Segment;
              try {
                seg = addGeneratedPassage(2, quiz.track);
              } catch {
                continue;
              }
              const segPassage = passages.find((p) => p.id === seg.passageId);
              if (!segPassage) continue;
              passageMap36.set(segPassage.id, segPassage);
              const allValid = seg.questions.every(
                (q) => auditQuestion(q, segPassage).verdict === 'VALID',
              );
              if (!allValid) continue;
              segments.push(seg);
              collected += seg.questions.length;
            }
            if (collected < size) {
              throw new Error(
                `§51: could not generate level-2 reading replacements for group in ${quiz.id} (needed ${size}, got ${collected})`,
              );
            }
            let position = 0;
            for (const seg of segments) {
              if (position >= size) break;
              const take = Math.min(seg.questions.length, size - position);
              const segQuestions = seg.questions.slice(0, take);
              for (const q of segQuestions) {
                scoreOf(q);
                const oldId = group.questionIds[position];
                replacements.set(oldId, q.id);
                section51Hidden.push({
                  oldQuestionId: oldId,
                  newQuestionId: q.id,
                  reason: 'level too low for ages 12-14 (§51.2)',
                });
                position += 1;
              }
              newGroups.push({
                passageId: seg.passageId,
                topicId: 'reading',
                title: passages.find((p) => p.id === seg.passageId)?.title,
                questionIds: segQuestions.map((q) => q.id),
              });
            }
          }
          quiz.groups = newGroups;
        }
        quiz.questionIds = quiz.questionIds.map((qid) => {
          const groupMapped51 = replacements.get(qid);
          if (groupMapped51) return groupMapped51;
          const old = byId36.get(qid);
          if (!old) return qid;
          const isArith = old.topicId === 'arithmetic';
          // §52.2: q-73 of exam-a-1 as worded in the owner screenshot
          // ("× 9 □ + 49 = 13", options 8/4/14/5) matches neither
          // reading (□ = −4 / □ = 62/9) → hidden and replaced; the
          // bank's stored stem is kept in source (§48.1 precedent).
          const isFlagged48 = ['q-44', 'q-45', 'q-73'].includes(old.id);
          const singleOp51 = isArith && countOps48(old.stem) < 2;
          // §52.3 scan: malformed placeholder equations whose readings
          // match no option are hidden in every ages 12–14 exam.
          const malformed52 =
            isMalformedPlaceholderEquation(old.stem) &&
            !placeholderReadingMatchesOption(old);
          // §51: below authored level 2 (non-passage items; passage
          // groups were replaced whole above) or single-operation
          // arithmetic. Passage-bound leftovers cannot be replaced
          // singly and stay flagged by the §51 validator.
          const tooEasy51 = !old.passageId && old.difficulty < 2;
          const needsArithRepair =
            isFlagged48 || singleOp51 || tooEasy51 || malformed52;
          if (!needsArithRepair) return qid;
          let replacement: Question | null = null;
          for (let attempt = 0; attempt < 200 && !replacement; attempt += 1) {
            let candidate: Question;
            if (isArith) {
              const accepted = accept(
                generateTwoStepArithmetic(rng, old.difficulty >= 3 ? 3 : 2),
                old.track,
                undefined,
              );
              if (!accepted) continue;
              candidate = accepted;
            } else if (old.topicId === 'sentences') {
              const accepted = accept(
                generateSentenceExtra(rng, old.difficulty >= 3 ? 3 : 2),
                old.track,
                undefined,
              );
              if (!accepted) continue;
              candidate = accepted;
            } else {
              try {
                candidate = genOne(old.topicId, old.difficulty >= 3 ? 3 : 2, old.track);
              } catch {
                break;
              }
            }
            byId36.set(candidate.id, candidate);
            scoreOf(candidate);
            if (!validWithKey48(candidate)) continue;
            if (candidate.difficulty < 2) continue;
            if (candidate.topicId === 'arithmetic' && countOps48(candidate.stem) < 2) continue;
            replacement = candidate;
          }
          if (!replacement) {
            throw new Error(`§48/§51: could not find a level≥2 replacement for ${qid} in ${quiz.id}`);
          }
          replacements.set(qid, replacement.id);
          difficultySwaps48.push({ oldQuestionId: qid, newQuestionId: replacement.id });
          if (singleOp51 || tooEasy51) {
            section51Hidden.push({
              oldQuestionId: qid,
              newQuestionId: replacement.id,
              reason:
                qid === 'q-61'
                  ? 'level too low for ages 12-14 (§51.2); CONTRADICTORY as worded in §51.3 screenshot: "3 − 3 × 3" = −6 is not among the options (9, 6, 12, 7)'
                  : singleOp51
                    ? 'single-operation arithmetic (§51.2)'
                    : 'level too low for ages 12-14 (§51.2)',
            });
          }
          return replacement.id;
        });
        if (quiz.groups) {
          quiz.groups = quiz.groups.map((group) => ({
            ...group,
            questionIds: group.questionIds.map((id) => replacements.get(id) ?? id),
          }));
        }
      }
    }

    for (const quiz of quizzes) {
      if (quiz.kind !== 'review' || quiz.level !== 3) continue;
      for (const qid of [...quiz.questionIds]) {
        const old = byId36.get(qid);
        if (!old || (old.difficultyScore ?? 0) > 3 || old.passageId) continue;
        let replacement: Question | null = null;
        for (let attempt = 0; attempt < 60 && !replacement; attempt += 1) {
          let candidate: Question;
          try {
            candidate = genOne(old.topicId, 3, old.track);
          } catch {
            break; // generator exhausted for this topic — keep the original
          }
          byId36.set(candidate.id, candidate);
          if (scoreOf(candidate) >= 7 && auditOne36(candidate) === 'VALID') {
            replacement = candidate;
          }
        }
        if (!replacement) continue;
        const replacementId = replacement.id;
        quiz.questionIds = quiz.questionIds.map((id) => (id === qid ? replacementId : id));
        if (quiz.groups) {
          quiz.groups = quiz.groups.map((group) => ({
            ...group,
            questionIds: group.questionIds.map((id) => (id === qid ? replacementId : id)),
          }));
        }
        difficultySwaps.push({
          quizId: quiz.id,
          oldQuestionId: qid,
          newQuestionId: replacementId,
          oldScore: old.difficultyScore ?? 0,
          newScore: replacement.difficultyScore ?? 0,
        });
      }
    }

    for (const quiz of quizzes) {
      if (quiz.kind !== 'review') continue;
      const scores = quiz.questionIds.map((id) => byId36.get(id)?.difficultyScore ?? 5);
      const avg = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
      quiz.level = levelForAverage(avg);
    }

    // Prune §36 search candidates that were generated but not swapped
    // in: the bank keeps only quiz-referenced questions (and §25-flagged
    // ones, which stay in source data by design).
    const referenced = new Set<string>(flaggedIds);
    // §41 English items removed by owner rule stay in the bank too.
    for (const id of removedEnglishIds) referenced.add(id);
    for (const q of questions) if (q.removedByOwnerRule) referenced.add(q.id);
    for (const quiz of quizzes) for (const qid of quiz.questionIds) referenced.add(qid);
    // Swapped-out originals stay in the bank (like §25-flagged ones).
    for (const swap of difficultySwaps) referenced.add(swap.oldQuestionId);
    // §48 hidden originals (incl. exam-a-1 q-44/q-45) stay by design.
    for (const swap48 of difficultySwaps48) referenced.add(swap48.oldQuestionId);
    // §51 hidden originals stay in the bank too (§51.2: hide, never delete).
    for (const hidden51 of section51Hidden) referenced.add(hidden51.oldQuestionId);
    const kept = questions.filter((q) => referenced.has(q.id));
    if (kept.length !== questions.length) {
      questions.splice(0, questions.length, ...kept);
    }
  }

  // ---- §54 Lev track libraries (generated LAST, after §§25/36/48, so
  // the pre-existing bank and its repair passes are untouched; the
  // self-check below applies the §18/§48 rules to the new items) ----
  const genVerbalGiftedPlan = (plan: Difficulty[]): Question[] =>
    plan.map((d) => {
      for (let attempt = 0; attempt < 2000; attempt += 1) {
        const accepted = accept(generateVerbalGifted(rng, d), 'gifted', undefined);
        if (accepted) return accepted;
      }
      throw new Error('Could not generate a unique gifted verbal question');
    });

  // מבחן מחוננים sheets: same chapter structure as the grades 7–9 sheets.
  for (let i = 1; i <= 15; i += 1) {
    // Levels 2–3 only: the level-1 verbal/logic generator pools are
    // already exhausted by the existing bank (dedupe), and §54 targets
    // the grades 7–9 level anyway.
    const level = (i <= 8 ? 2 : 3) as Difficulty;
    addQuiz({
      id: `sheet-gifted-${i}`,
      kind: 'review',
      track: 'gifted',
      title: `דף מחוננים ${i}`,
      description: 'תרגול במבנה מבחן המחוננים: כמותי, מילולי, צורני ומכניקה.',
      level,
      estimatedMinutes: level === 2 ? 15 : 18,
      segments: [
        { topicId: 'arithmetic', questions: genArithmetic31(planForLevel(rng, level, 3), 'gifted') },
        { topicId: 'wordproblems', questions: genByPlan('wordproblems', planForLevel(rng, level, 2), 'gifted') },
        { topicId: 'mechanics', questions: genByPlan('mechanics', filled(level, 1), 'gifted') },
        { topicId: 'verbal', questions: genVerbalGiftedPlan(filled(level, 1)) },
        { topicId: 'sentences', questions: genSentencesExtra(planForLevel(rng, level, 3), 'gifted') },
        { topicId: 'logic', questions: genByPlan('logic', filled(level, 1), 'gifted') },
        { topicId: 'figures', questions: genByPlan('figures', planForLevel(rng, level, 3), 'gifted') },
      ],
    });
  }

  // מבחן מחוננים exams: exactly 100 questions, levels 2–3 only, and
  // two-operation arithmetic — compliant with §§36/48 by construction.
  const genTwoStepGifted = (plan: Difficulty[], track: TrackId): Question[] =>
    plan.map((d) => {
      for (let attempt = 0; attempt < 2000; attempt += 1) {
        const accepted = accept(generateTwoStepArithmetic(rng, d), track, undefined);
        if (accepted) return accepted;
      }
      throw new Error('Could not generate a unique two-step gifted arithmetic question');
    });
  for (let exam = 1; exam <= 3; exam += 1) {
    const segments = examConfig.examComposition['gifted'].map((entry) => {
      const plan = planRising23(entry.count);
      return {
        topicId: entry.topicId,
        questions:
          entry.topicId === 'sentences'
            ? genSentencesExtra(plan, 'gifted')
            : entry.topicId === 'arithmetic'
              ? genTwoStepGifted(plan, 'gifted')
              : entry.topicId === 'verbal'
                ? genVerbalGiftedPlan(plan)
                : genByPlan(entry.topicId, plan, 'gifted'),
      };
    });
    addQuiz({
      id: `exam-gifted-${exam}`,
      kind: 'exam',
      track: 'gifted',
      title: `מבחן מחוננים ${exam}`,
      description: 'הדמיית מבחן המחוננים במבנה הפרקים של כיתות ז׳–ח׳.',
      estimatedMinutes: examConfig.defaultExamMinutes,
      timeLimitMinutes: examConfig.defaultExamMinutes,
      segments,
    });
  }

  // תעודות כיתה ה׳ וו׳: a short guide passage + practice questions about
  // reading a school report (original generic content, not any real report).
  {
    const reportsPassageId = 'p-reports-guide';
    const reportsText =
      'תעודת בית הספר מספרת את סיפור השנה של התלמיד. בראש התעודה מופיעים שם התלמיד, הכיתה ושנת הלימודים. אחר כך מופיע ציון לכל מקצוע, ולצידו לעיתים גם הערת המורה על ההתנהלות בשיעור. בסוף התעודה מופיעים נתונים על נוכחות והתנהגות. כדי לקרוא תעודה היטב, בודקים את המגמה לאורך השנה ולא רק ציון אחד, קוראים את כל הערות המורים ומחפשים דפוסים שחוזרים בכמה מקצועות.';
    passages.push({ id: reportsPassageId, title: 'איך קוראים תעודה?', text: reportsText });
    usedPassageTexts.add(reportsText);
    const reportsDefs: { stem: string; options: string[]; correct: number; explanation: string }[] = [
      { stem: 'מה מופיע בראש התעודה?', options: ['שם התלמיד, הכיתה ושנת הלימודים', 'רק הציונים של התלמיד', 'שם בית הספר בלבד', 'רשימת הספרים לשנה הבאה'], correct: 0, explanation: 'הקטע אומר שבראש התעודה מופיעים שם התלמיד, הכיתה ושנת הלימודים.' },
      { stem: 'מה מופיע לצד הציון של מקצוע?', options: ['מחיר הספרים של המקצוע', 'לעיתים גם הערת המורה', 'שם המחבר של הספר', 'רשימת החברים לכיתה'], correct: 1, explanation: 'לצד הציון מופיעה לעיתים גם הערת המורה על ההתנהלות בשיעור.' },
      { stem: 'על מה כדאי להסתכל כשקוראים ציונים?', options: ['רק על הציון הגבוה ביותר', 'רק על הציון הראשון', 'המגמה לאורך השנה', 'רק על ממוצע אחד'], correct: 2, explanation: 'הקטע ממליץ לבדוק את המגמה לאורך השנה ולא רק ציון אחד.' },
      { stem: 'מה מחפשים בהערות המורים?', options: ['רק הערה אחת ארוכה', 'רק שגיאות כתיב', 'רק את סדר המקצועות', 'דפוסים שחוזרים בכמה מקצועות'], correct: 3, explanation: 'קוראים את כל הערות המורים ומחפשים דפוסים שחוזרים בכמה מקצועות.' },
      { stem: 'היכן מופיעים נתונים על נוכחות?', options: ['בסוף התעודה, לצד נתוני ההתנהגות', 'בראש התעודה', 'לצד הציון במתמטיקה', 'בכלל לא מופיעים בתעודה'], correct: 0, explanation: 'בסוף התעודה מופיעים נתונים על נוכחות והתנהגות.' },
      { stem: 'מה מספרת תעודת בית הספר?', options: ['רק את הציונים של השבוע האחרון', 'את סיפור השנה של התלמיד', 'רק את שמות המורים', 'רק את לוח החגים'], correct: 1, explanation: 'תעודת בית הספר מספרת את סיפור השנה של התלמיד.' },
      { stem: 'מה נכון לעשות כשקוראים תעודה?', options: ['לקרוא רק את הציון הראשון', 'לדלג על הערות המורים', 'לקרוא את כל הערות המורים', 'לבדוק רק את המקצוע האהוב'], correct: 2, explanation: 'הקטע אומר שכדי לקרוא תעודה היטב, קוראים את כל הערות המורים.' },
      { stem: 'מה עוד מופיע בתעודה חוץ מהציונים?', options: ['תמונה של הכיתה', 'רשימת קניות', 'לוח זמנים של ההסעות', 'נתונים על נוכחות והתנהגות'], correct: 3, explanation: 'חוץ מהציונים מופיעים בתעודה נתונים על נוכחות והתנהגות.' },
    ];
    const reportsQuestions: Question[] = [];
    for (const def of reportsDefs) {
      const accepted = accept(
        {
          topicId: 'reading',
          difficulty: 1,
          stem: def.stem,
          options: def.options.map((text) => ({ text })),
          correctIndex: def.correct,
          explanation: def.explanation,
        },
        'reports',
        reportsPassageId,
      );
      if (!accepted) throw new Error(`Reports guide question was rejected: ${def.stem}`);
      reportsQuestions.push(accepted);
    }
    addQuiz({
      id: 'sheet-reports-1',
      kind: 'review',
      track: 'reports',
      title: 'תעודות כיתה ה׳ וו׳ — מדריך ותרגול',
      description: 'מדריך קצר ותרגול בקריאת תעודות בית ספר.',
      level: 1,
      estimatedMinutes: 10,
      segments: [{ passageId: reportsPassageId, topicId: 'reading', title: 'איך קוראים תעודה?', questions: reportsQuestions }],
    });
  }

  // §54 self-check: every new item must be solver-VALID with its key,
  // arithmetic must have at least two operations; score like §36 and
  // recompute gifted sheet labels from their averages.
  {
    const byId54 = new Map(questions.map((q) => [q.id, q]));
    const passageById54 = new Map(passages.map((p) => [p.id, p]));
    const countOps54 = (stem: string): number => {
      const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
      if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
      return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
    };
    const score54 = (q: Question): void => {
      const scored = scoreQuestion(
        q,
        q.passageId ? passageById54.get(q.passageId) : undefined,
      );
      q.difficultyScore = scored.score;
      q.difficultyFeatures = scored.features;
    };
    const validWithKey54 = (candidate: Question): boolean => {
      const outcome = auditQuestion(
        candidate,
        candidate.passageId ? passageById54.get(candidate.passageId) : undefined,
      );
      return (
        outcome.verdict === 'VALID' &&
        outcome.validIndices.length === 1 &&
        outcome.validIndices[0] === candidate.correctIndex
      );
    };
    for (const quiz of quizzes.filter((q) => q.track === 'gifted' || q.track === 'reports')) {
      const replacements54 = new Map<string, string>();
      quiz.questionIds = quiz.questionIds.map((qid) => {
        const old = byId54.get(qid);
        if (!old) return qid;
        const badOps = old.topicId === 'arithmetic' && countOps54(old.stem) < 2;
        if (!badOps && validWithKey54(old)) {
          score54(old);
          return qid;
        }
        let replacement: Question | null = null;
        for (let attempt = 0; attempt < 300 && !replacement; attempt += 1) {
          let candidate: Question | null = null;
          if (old.topicId === 'arithmetic') {
            candidate = accept(
              generateTwoStepArithmetic(rng, old.difficulty >= 3 ? 3 : 2),
              old.track,
              undefined,
            );
          } else if (old.topicId === 'sentences') {
            candidate = accept(
              generateSentenceExtra(rng, old.difficulty >= 3 ? 3 : 2),
              old.track,
              undefined,
            );
          } else if (old.topicId === 'verbal' && old.track === 'gifted') {
            candidate = accept(
              generateVerbalGifted(rng, old.difficulty >= 3 ? 3 : 2),
              old.track,
              undefined,
            );
          } else if (old.topicId === 'reading') {
            continue; // hand-written reports items are verified, never regenerated
          } else {
            try {
              candidate = genOne(old.topicId, Math.max(2, old.difficulty) as Difficulty, old.track);
            } catch {
              break;
            }
          }
          if (!candidate) continue;
          byId54.set(candidate.id, candidate);
          if (candidate.topicId === 'arithmetic' && countOps54(candidate.stem) < 2) continue;
          if (validWithKey54(candidate)) replacement = candidate;
        }
        if (!replacement) {
          throw new Error(`§54: could not repair ${qid} in ${quiz.id}`);
        }
        score54(replacement);
        replacements54.set(qid, replacement.id);
        return replacement.id;
      });
      if (quiz.groups) {
        quiz.groups = quiz.groups.map((group) => ({
          ...group,
          questionIds: group.questionIds.map((id) => replacements54.get(id) ?? id),
        }));
      }
      if (quiz.kind === 'review' && quiz.track === 'gifted') {
        const scores = quiz.questionIds.map((id) => byId54.get(id)?.difficultyScore ?? 5);
        quiz.level = levelForAverage(
          scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length),
        );
      }
    }
    // Prune §54 candidates that were generated but repaired away, so
    // the bank keeps only quiz-referenced gifted/reports questions
    // (mirrors the §36 prune above).
    const referenced54 = new Set(quizzes.flatMap((q) => q.questionIds));
    const kept54 = questions.filter(
      (q) => (q.track !== 'gifted' && q.track !== 'reports') || referenced54.has(q.id),
    );
    if (kept54.length !== questions.length) {
      questions.splice(0, questions.length, ...kept54);
    }
  }

  return { passages, questions, quizzes, flaggedIds, difficultySwaps, removedEnglishIds, section51Hidden };
}

const bundle = buildContent();

export const passages: Passage[] = bundle.passages;
export const questions: Question[] = bundle.questions;
export const quizzes: Quiz[] = bundle.quizzes;
/** §25: non-VALID questions kept in source data but hidden from quizzes. */
export const flaggedQuestionIds: Set<string> = bundle.flaggedIds;
/** §36: swaps made while removing easy questions from challenging sheets. */
export const difficultySwaps: DifficultySwap[] = bundle.difficultySwaps;
/** §41 English items removed by owner rule (kept in bank, hidden everywhere). */
export const removedEnglishQuestionIds: Set<string> = bundle.removedEnglishIds;
/** §51 items hidden from ages 12–14 exams for level/single-operation reasons (kept in bank). */
export const section51HiddenItems = bundle.section51Hidden;

export const passageById = new Map(passages.map((p) => [p.id, p]));
export const questionById = new Map(questions.map((q) => [q.id, q]));
export const quizById = new Map(quizzes.map((q) => [q.id, q]));

export function getQuiz(quizId: string): Quiz | undefined {
  return quizById.get(quizId);
}

export function getQuizQuestions(quiz: Quiz): Question[] {
  return quiz.questionIds
    .map((id) => questionById.get(id))
    .filter((q): q is Question => Boolean(q));
}

export function getGroups(quiz: Quiz): { passage?: Passage; topicId: TopicId; title?: string; questions: Question[] }[] {
  if (!quiz.groups || quiz.groups.length === 0) {
    return [{ topicId: quiz.topicIds[0] ?? 'arithmetic', questions: getQuizQuestions(quiz) }];
  }
  return quiz.groups.map((g) => ({
    passage: g.passageId ? passageById.get(g.passageId) : undefined,
    topicId: g.topicId,
    title: g.title,
    questions: g.questionIds
      .map((id) => questionById.get(id))
      .filter((q): q is Question => Boolean(q)),
  }));
}
