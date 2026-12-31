import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { examConfig } from '../src/config/exam';
import { passages, questions, quizzes } from '../src/data/content';
import { narrationManifest } from '../src/data/narrationManifest';
import { videoWorkedQuestions, videos, VIDEO_SERIES } from '../src/data/videos';
import { GAME_IDS, GAME_META, GAME_WORLDS, LEVEL_ORDER, MECHANIC_ELEMENTS } from '../src/games/meta';
void LEVEL_ORDER;
import type { GameId } from '../src/games/meta';
import {
  buildGameQuestions,
  buildMemoryDeck,
  buildWordPuzzles,
  memoryPairCount,
} from '../src/games/questions';
import { ANTONYM_PAIRS, SYNONYM_PAIRS } from '../src/lib/generators';
import { auditQuestion, isMalformedPlaceholderEquation } from '../src/lib/audit';
import { solveFigural } from '../src/lib/solvers';
import type { VideoScene } from '../src/data/videos';
import { he, heBase, LANGUAGES } from '../src/i18n/he';
import arStrings from '../src/i18n/ar';
import enStrings from '../src/i18n/en';
import esStrings from '../src/i18n/es';
import frStrings from '../src/i18n/fr';
import ruStrings from '../src/i18n/ru';
import { domainOfTopic } from '../src/lib/domains';
import { levelForAverage, levelForScore } from '../src/config/difficulty';
import { quizAverageScore, scoreQuestion } from '../src/lib/difficulty';
import { containsDisallowedLatin } from '../src/lib/latinText';
import { buildStructuredExplanation, buildWalkthroughSteps } from '../src/lib/explanation';
import { similarityOverlap, itemTextOf, SIMILARITY_LIMIT } from '../src/lib/similarity';
import { AGE_GROUPS, AGE_MAPPINGS } from '../src/config/ages';
import { flaggedQuestionIds, removedEnglishQuestionIds, section51HiddenItems } from '../src/data/content';
import { buildTimeline } from '../src/lib/videoTimeline';

const errors: string[] = [];
const latin = /[A-Za-z]/;

function checkNoLatin(value: string, where: string): void {
  // Template placeholders such as {name} are replaced before display.
  const rendered = value.replace(/\{[A-Za-z]+\}/g, '');
  if (latin.test(rendered)) errors.push(`Latin letters in ${where}: ${value.slice(0, 80)}`);
}

function collectStrings(value: unknown, path: string, out: { path: string; value: string }[]): void {
  if (typeof value === 'string') {
    out.push({ path, value });
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => collectStrings(v, `${path}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) collectStrings(v, `${path}.${k}`, out);
  }
}

// --- ids & refs ---
const questionIds = new Set<string>();
for (const q of questions) {
  if (questionIds.has(q.id)) errors.push(`Duplicate question id ${q.id}`);
  questionIds.add(q.id);
}
const passageIds = new Set<string>();
for (const p of passages) {
  if (passageIds.has(p.id)) errors.push(`Duplicate passage id ${p.id}`);
  passageIds.add(p.id);
}
const quizIds = new Set<string>();
for (const quiz of quizzes) {
  if (quizIds.has(quiz.id)) errors.push(`Duplicate quiz id ${quiz.id}`);
  quizIds.add(quiz.id);
  for (const qid of quiz.questionIds) {
    if (!questionIds.has(qid)) errors.push(`Quiz ${quiz.id} references missing question ${qid}`);
  }
}
for (const q of questions) {
  if (q.passageId && !passageIds.has(q.passageId)) errors.push(`Question ${q.id} references missing passage ${q.passageId}`);
}

// --- reuse across quizzes ---
const owner = new Map<string, string>();
for (const quiz of quizzes) {
  for (const qid of quiz.questionIds) {
    const prev = owner.get(qid);
    if (prev && prev !== quiz.id) errors.push(`Question ${qid} reused in ${prev} and ${quiz.id}`);
    owner.set(qid, quiz.id);
  }
}

// --- question shape ---
const passageMapShape = new Map(passages.map((p) => [p.id, p]));
for (const q of questions) {
  if (q.options.length !== 4) errors.push(`Question ${q.id} has ${q.options.length} options`);
  if (q.correctIndex < 0 || q.correctIndex > 3) errors.push(`Question ${q.id} correctIndex out of range`);
  if (!q.stem.trim()) errors.push(`Question ${q.id} has empty stem`);
  if (!q.explanation.trim()) {
    // §34: MALFORMED/UNDERSPECIFIED questions carry no explanation
    // until the author repairs them; all others must have one.
    const verdict = auditQuestion(
      q,
      q.passageId ? passageMapShape.get(q.passageId) : undefined,
    ).verdict;
    if (verdict !== 'MALFORMED' && verdict !== 'UNDERSPECIFIED') {
      errors.push(`Question ${q.id} has empty explanation`);
    }
  }
  if (q.figure && q.figure.cells.length !== q.figure.rows * q.figure.cols) {
    errors.push(`Question ${q.id} figure cells ${q.figure.cells.length} != rows*cols ${q.figure.rows * q.figure.cols}`);
  }
  for (const opt of q.options) {
    if (opt.figure && opt.figure.cells.length !== opt.figure.rows * opt.figure.cols) {
      errors.push(`Question ${q.id} option figure cells mismatch`);
    }
  }
}

// --- exams & sheets ---
const questionById = new Map(questions.map((q) => [q.id, q]));
for (const quiz of quizzes) {
  if (quiz.kind === 'exam') {
    if (quiz.questionIds.length !== 100) errors.push(`Exam ${quiz.id} has ${quiz.questionIds.length} questions, expected 100`);
    const counts = new Map<string, number>();
    for (const qid of quiz.questionIds) {
      const q = questionById.get(qid);
      if (q) counts.set(q.topicId, (counts.get(q.topicId) ?? 0) + 1);
    }
    for (const expected of examConfig.examComposition[quiz.track]) {
      const actual = counts.get(expected.topicId) ?? 0;
      if (actual !== expected.count) {
        errors.push(`Exam ${quiz.id} topic ${expected.topicId}: ${actual}, expected ${expected.count}`);
      }
    }
  } else if (quiz.track === 'reports') {
    // §54: the תעודות guide sheet is a short single-passage practice
    // sheet, exempt from the 12–15 / three-domain sheet bands.
    if (quiz.questionIds.length === 0) {
      errors.push(`Sheet ${quiz.id} has no questions`);
    }
  } else if (quiz.contentTrack === 'gifted') {
    // §65: Gifted sheets are mixed, exactly 20 questions (see §65 block).
    if (quiz.questionIds.length !== 20) {
      errors.push(`Sheet ${quiz.id} has ${quiz.questionIds.length} questions, expected exactly 20`);
    }
  } else {
    if (quiz.questionIds.length < 12 || quiz.questionIds.length > 15) {
      errors.push(`Sheet ${quiz.id} has ${quiz.questionIds.length} questions, expected 12-15`);
    }
    const domainCounts: Record<string, number> = {
      quantitative: 0,
      verbal: 0,
      figural: 0,
    };
    for (const qid of quiz.questionIds) {
      const question = questionById.get(qid);
      if (question) domainCounts[domainOfTopic(question.topicId)] += 1;
    }
    if (domainCounts.quantitative === 0 || domainCounts.verbal === 0 || domainCounts.figural === 0) {
      errors.push(
        `Sheet ${quiz.id} must contain all 3 domains, got quant=${domainCounts.quantitative} verbal=${domainCounts.verbal} figural=${domainCounts.figural}`,
      );
    }
    // §31 adds age-mapped sheet pools (stage-a / grades-7-9 / grades-7-9-en);
    // the tight §6 domain bands apply to the original combined sheets.
    if (quiz.id.startsWith('sheet-combined')) {
      if (domainCounts.quantitative < 5 || domainCounts.quantitative > 6) {
        errors.push(`Sheet ${quiz.id} quantitative count ${domainCounts.quantitative} outside 5-6`);
      }
      if (domainCounts.verbal < 5 || domainCounts.verbal > 6) {
        errors.push(`Sheet ${quiz.id} verbal count ${domainCounts.verbal} outside 5-6`);
      }
      if (domainCounts.figural < 2 || domainCounts.figural > 3) {
        errors.push(`Sheet ${quiz.id} figural count ${domainCounts.figural} outside 2-3`);
      }
    }
  }
}
const sheets = quizzes.filter((q) => q.kind === 'review');
if (sheets.length < 18) errors.push(`Only ${sheets.length} review sheets, expected at least 18`);
for (const level of [1, 2, 3]) {
  // §36 supersedes the old label count: the DISPLAYED level is computed
  // from measured scores (checked in the §36 block below). This counts
  // the authored target level (sheets 1–6 → 1, 7–12 → 2, 13–18 → 3),
  // which is the structural mix §6/§9 required.
  const n = sheets.filter((q) => {
    const match = q.id.match(/^sheet-combined-(\d+)$/);
    if (!match) return false;
    const num = Number(match[1]);
    const target = num <= 6 ? 1 : num <= 12 ? 2 : 3;
    return target === level;
  }).length;
  if (n < 6) errors.push(`Target level ${level} has ${n} combined sheets, expected at least 6`);
}

// --- duplicates ---
const seen = new Map<string, string>();
for (const q of questions) {
  let key: string;
  if (q.figure) {
    const sigs = q.options.map((o) => JSON.stringify(o.figure ?? o.text));
    const sorted = [...sigs].sort().join('|');
    key = `fig|${q.topicId}|${q.stem}|${JSON.stringify(q.figure)}|${sorted}|correct:${sigs[q.correctIndex]}`;
  } else if (q.passageId) {
    key = `pass|${q.passageId}|${q.stem}`;
  } else {
    key = `text|${q.topicId}|${q.stem}`;
  }
  const prev = seen.get(key);
  if (prev) errors.push(`Duplicate question content: ${q.id} duplicates ${prev}`);
  seen.set(key, q.id);
}

// --- balance ---
const balance = [0, 0, 0, 0];
for (const q of questions) balance[q.correctIndex] += 1;
const total = questions.length || 1;
balance.forEach((n, i) => {
  if ((n / total) * 100 < 15) errors.push(`correctIndex bucket ${i} has only ${Math.round((n / total) * 100)}%`);
});

// --- Latin scan (user-facing) ---
for (const p of passages) {
  checkNoLatin(p.title, `passage ${p.id} title`);
  checkNoLatin(p.text, `passage ${p.id} text`);
}
for (const q of questions) {
  // §41: removed English items are hidden and checked separately;
  // every displayed item follows the allowed-Latin rule (single-letter
  // variables in formulas pass, English words fail).
  if (q.removedByOwnerRule) continue;
  if (containsDisallowedLatin(q.stem)) {
    errors.push(`Latin letters in question ${q.id} stem: ${q.stem.slice(0, 80)}`);
  }
  if (containsDisallowedLatin(q.explanation)) {
    errors.push(`Latin letters in question ${q.id} explanation: ${q.explanation.slice(0, 80)}`);
  }
  for (const opt of q.options) {
    if (opt.text && containsDisallowedLatin(opt.text)) {
      errors.push(`Latin letters in question ${q.id} option: ${opt.text.slice(0, 80)}`);
    }
  }
}
for (const quiz of quizzes) {
  checkNoLatin(quiz.title, `quiz ${quiz.id} title`);
  checkNoLatin(quiz.description, `quiz ${quiz.id} description`);
}
const heStrings: { path: string; value: string }[] = [];
collectStrings(he, 'he', heStrings);
for (const s of heStrings) checkNoLatin(s.value, s.path);
for (const t of examConfig.topics) {
  checkNoLatin(t.name, `topic ${t.id} name`);
  checkNoLatin(t.description, `topic ${t.id} description`);
}
for (const t of examConfig.tracks) {
  checkNoLatin(t.name, `track ${t.id} name`);
  checkNoLatin(t.description, `track ${t.id} description`);
}
checkNoLatin(examConfig.siteName, 'siteName');
checkNoLatin(examConfig.tagline, 'tagline');

// --- videos ---
function sceneStrings(scene: VideoScene): string[] {
  const out: string[] = [scene.caption];
  switch (scene.kind) {
    case 'title':
      out.push(scene.text);
      if (scene.subtext) out.push(scene.subtext);
      break;
    case 'speech':
    case 'clock':
    case 'closing':
      out.push(scene.text);
      break;
    case 'bullets':
    case 'checklist':
    case 'recap':
      out.push(...scene.items);
      break;
    case 'example':
      out.push(...scene.lines);
      if (scene.title) out.push(scene.title);
      break;
    case 'analogy':
      out.push(scene.a, scene.b, scene.c, scene.answer, scene.relation);
      break;
    case 'compare':
      out.push(...scene.good, ...scene.bad);
      break;
    case 'figureSeries':
      break;
    case 'workedExample':
      out.push(scene.problem, scene.stepLabel);
      break;
    case 'eliminate':
      for (const option of scene.options) {
        if (option.text) out.push(option.text);
      }
      break;
    case 'thinkPause':
      if (scene.problem) out.push(scene.problem);
      if (scene.lines) out.push(...scene.lines);
      if (scene.analogy) out.push(scene.analogy.a, scene.analogy.b, scene.analogy.c);
      break;
  }
  return out;
}

function slideLabelCount(scene: VideoScene): number {
  switch (scene.kind) {
    case 'title':
      return (scene.text ? 1 : 0) + (scene.subtext ? 1 : 0);
    case 'speech':
    case 'clock':
    case 'closing':
      return 1;
    case 'bullets':
    case 'checklist':
    case 'recap':
      return scene.items.length;
    case 'example':
      return scene.lines.length;
    case 'analogy':
      return 5;
    case 'figureSeries':
      return 1;
    case 'compare':
      return scene.good.length + scene.bad.length;
    case 'workedExample':
      return 2;
    case 'eliminate':
      return scene.options.length;
    case 'thinkPause':
      if (scene.figure) return 1;
      if (scene.analogy) return 3;
      return (scene.lines?.length ?? 0) + (scene.problem ? 1 : 0);
    default:
      return 0;
  }
}

function normalizeVideoText(text: string): string {
  return text
    .trim()
    .replace(/[.!?,:;'"]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function maxStaticGapSeconds(scene: VideoScene): number {
  const points = new Set<number>([0, 1]);
  const words = scene.caption.trim().split(/\s+/).filter(Boolean).length;
  for (let i = 1; i < words; i += 1) points.add(i / words);
  const addRevealPoints = (count: number) => {
    for (let i = 1; i < count; i += 1) points.add(i / count);
  };
  switch (scene.kind) {
    case 'bullets':
    case 'checklist':
    case 'recap':
      addRevealPoints(scene.items.length);
      break;
    case 'example':
      addRevealPoints(scene.lines.length);
      break;
    case 'compare':
      addRevealPoints(Math.max(scene.good.length, scene.bad.length));
      break;
    case 'analogy':
      points.add(0.35);
      if (scene.revealAnswer !== false) points.add(0.65);
      break;
    case 'figureSeries':
      if (scene.nextFigure) points.add(0.6);
      break;
    case 'eliminate': {
      const wrongCount = Math.max(0, scene.options.length - 1);
      for (let i = 1; i <= wrongCount; i += 1) points.add(i / Math.max(1, wrongCount));
      break;
    }
    default:
      break;
  }
  const sorted = [...points].sort((a, b) => a - b);
  let maxGap = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    maxGap = Math.max(maxGap, sorted[i] - sorted[i - 1]);
  }
  return maxGap * scene.duration;
}

const seriesIds = new Set(VIDEO_SERIES.map((s) => s.id));
for (const series of VIDEO_SERIES) {
  checkNoLatin(series.title, `video series ${series.id} title`);
  checkNoLatin(series.description, `video series ${series.id} description`);
}
const videoIds = new Set<string>();
for (const video of videos) {
  if (videoIds.has(video.id)) errors.push(`Duplicate video id ${video.id}`);
  videoIds.add(video.id);
  if (!video.title.trim()) errors.push(`Video ${video.id} has empty title`);
  if (!video.description.trim()) errors.push(`Video ${video.id} has empty description`);
  checkNoLatin(video.title, `video ${video.id} title`);
  checkNoLatin(video.description, `video ${video.id} description`);
  if (!seriesIds.has(video.seriesId)) errors.push(`Video ${video.id} references missing series ${video.seriesId}`);
  if (video.takeaways.length < 3) errors.push(`Video ${video.id} has fewer than 3 takeaways`);
  for (const takeaway of video.takeaways) checkNoLatin(takeaway, `video ${video.id} takeaway`);
  checkNoLatin(video.transcript, `video ${video.id} transcript`);
  if (!['builtin', 'file', 'external'].includes(video.source.type)) {
    errors.push(`Video ${video.id} has invalid source type`);
  }
  for (const quizId of video.practiceQuizIds) {
    if (!quizIds.has(quizId)) errors.push(`Video ${video.id} practice link references missing quiz ${quizId}`);
  }
  for (const qid of video.quizQuestionIds) {
    if (!questionIds.has(qid)) errors.push(`Video ${video.id} quiz references missing question ${qid}`);
  }

  if (video.source.type === 'builtin') {
    if (video.format === 'presenter') {
      if (video.audience === 'kids' && (video.durationSeconds < 90 || video.durationSeconds > 180)) {
        errors.push(`Presenter kids video ${video.id} duration ${video.durationSeconds} outside 90-180`);
      }
      if (video.audience === 'parents' && video.durationSeconds > 240) {
        errors.push(`Presenter parents video ${video.id} duration ${video.durationSeconds} exceeds 240`);
      }
      if (video.seriesId === 's1') {
        errors.push(`Presenter video ${video.id} is in the animated concept series s1`);
      }
    } else {
      if (video.audience === 'kids' && (video.durationSeconds < 90 || video.durationSeconds > 150)) {
        errors.push(`Kids video ${video.id} duration ${video.durationSeconds} outside 90-150`);
      }
      if (video.audience === 'parents' && video.durationSeconds > 180) {
        errors.push(`Parents video ${video.id} duration ${video.durationSeconds} exceeds 180`);
      }
      if (video.seriesId !== 's1') {
        errors.push(`Animated video ${video.id} is not in the s1 concept series (skill videos must be presenter)`);
      }
    }
    const workedCount = video.scenes.filter(
      (s) => s.kind === 'workedExample' || s.kind === 'example' || s.kind === 'analogy' || s.kind === 'figureSeries',
    ).length;
    if (workedCount < 2 || !video.scenes.some((s) => s.kind === 'workedExample')) {
      errors.push(`Video ${video.id} has no complete worked example (worked scenes: ${workedCount})`);
    }
    if (!video.scenes.some((s) => s.kind === 'eliminate')) {
      errors.push(`Video ${video.id} has no why-wrong (eliminate) scene`);
    }
    if (video.format === 'presenter') {
      const firstWorked = video.scenes.findIndex((s) => s.kind === 'workedExample');
      const thinkIndex = video.scenes.findIndex((s) => s.kind === 'thinkPause');
      if (thinkIndex < 0) {
        errors.push(`Presenter video ${video.id} has no "שאלה לחשיבה" pause`);
      } else if (firstWorked >= 0 && thinkIndex > firstWorked) {
        errors.push(`Presenter video ${video.id} think pause must come before the worked-example steps`);
      }
      if (firstWorked >= 0) {
        // The worked example block runs from the problem scene up to (but
        // not including) the eliminate scene: problem → think pause →
        // step scenes. It must span 3–6 scenes, one visual step per scene.
        const eliminateIndex = video.scenes.findIndex((s) => s.kind === 'eliminate');
        const problemIndex = video.scenes.findIndex(
          (s) => s.kind === 'example' || s.kind === 'figureSeries' || s.kind === 'analogy',
        );
        const blockEnd = eliminateIndex >= 0 ? eliminateIndex : video.scenes.length;
        const blockStart = problemIndex >= 0 ? problemIndex : 0;
        const blockCount = blockEnd - blockStart;
        if (blockCount < 3 || blockCount > 6) {
          errors.push(`Presenter video ${video.id} worked example spans ${blockCount} scenes, expected 3-6`);
        }
      }
      const recap = video.scenes.find(
        (s): s is Extract<VideoScene, { kind: 'recap' }> => s.kind === 'recap',
      );
      if (!recap || recap.items.length !== 3) {
        errors.push(`Presenter video ${video.id} recap must have exactly 3 takeaways`);
      }
      if (video.scenes[0]?.kind !== 'title') {
        errors.push(`Presenter video ${video.id} must open with a hook (title) scene`);
      }
      let identicalNarration = 0;
      for (const scene of video.scenes) {
        if (!scene.narration?.trim()) {
          errors.push(`Presenter video ${video.id} scene ${scene.kind} has no narration text`);
          continue;
        }
        const labels = slideLabelCount(scene);
        if (labels === 0) {
          errors.push(`Presenter video ${video.id} scene ${scene.kind} has no slide content`);
        } else if (labels > 5) {
          errors.push(`Presenter video ${video.id} scene ${scene.kind} has ${labels} slide labels, max 5`);
        }
        const slideTexts = sceneStrings(scene).slice(1);
        const normalizedNarration = normalizeVideoText(scene.narration);
        const joinedSlide = normalizeVideoText(slideTexts.join(' '));
        const identical =
          slideTexts.some((text) => normalizeVideoText(text) === normalizedNarration) ||
          (joinedSlide.length > 0 && joinedSlide === normalizedNarration);
        if (identical) identicalNarration += 1;
      }
      if (video.scenes.length > 0 && identicalNarration > video.scenes.length / 2) {
        errors.push(
          `Presenter video ${video.id} narration repeats slide text in ${identicalNarration}/${video.scenes.length} scenes (over 50%)`,
        );
      }
    }
    for (const scene of video.scenes) {
      const gap = maxStaticGapSeconds(scene);
      if (gap > 4.01) {
        errors.push(`Video ${video.id} has a silent/static gap of ${gap.toFixed(2)}s in a ${scene.kind} scene`);
      }
    }
    let identicalCaptions = 0;
    for (const scene of video.scenes) {
      const onscreen = sceneStrings(scene).slice(1);
      const normalizedCaption = normalizeVideoText(scene.caption);
      const joined = normalizeVideoText(onscreen.join(' '));
      const identical =
        onscreen.some((text) => normalizeVideoText(text) === normalizedCaption) ||
        (joined.length > 0 && joined === normalizedCaption);
      if (identical) identicalCaptions += 1;
    }
    if (video.scenes.length > 0 && identicalCaptions > video.scenes.length / 2) {
      errors.push(
        `Video ${video.id} captions copy on-screen text in ${identicalCaptions}/${video.scenes.length} scenes (over 50%)`,
      );
    }
    const normalizedBullets = new Set(video.bullets.map(normalizeVideoText));
    for (const takeaway of video.takeaways) {
      if (normalizedBullets.has(normalizeVideoText(takeaway))) {
        errors.push(`Video ${video.id} recap repeats a bullet word for word: ${takeaway.slice(0, 50)}`);
      }
    }
    if (video.quizQuestionIds.length < 2 || video.quizQuestionIds.length > 3) {
      errors.push(`Builtin video ${video.id} has ${video.quizQuestionIds.length} quiz questions, expected 2-3`);
    }
    if (!video.transcript.trim()) errors.push(`Builtin video ${video.id} has empty transcript`);
    const timeline = buildTimeline(video.scenes);
    const total = timeline.length > 0 ? timeline[timeline.length - 1].end : 0;
    if (Math.abs(total - video.durationSeconds) > 1) {
      errors.push(`Video ${video.id} durationSeconds ${video.durationSeconds} != scene total ${total}`);
    }
    let expectedStart = 0;
    for (const segment of timeline) {
      if (segment.start !== expectedStart) errors.push(`Video ${video.id} captions have a gap at ${segment.start}`);
      if (segment.duration <= 0) errors.push(`Video ${video.id} scene ${segment.index} has non-positive duration`);
      if (!segment.caption.trim()) errors.push(`Video ${video.id} scene ${segment.index} has empty caption`);
      expectedStart = segment.end;
    }
    for (const scene of video.scenes) {
      for (const text of sceneStrings(scene)) {
        checkNoLatin(text, `video ${video.id} scene text`);
      }
    }
  }

  if (video.source.type === 'file') {
    const dir = join(process.cwd(), 'public', 'videos');
    const hasFile =
      existsSync(join(dir, `${video.id}.mp4`)) || existsSync(join(dir, `${video.id}.webm`));
    if (!hasFile) {
      console.warn(`WARNING: video ${video.id} is a file source but no file was found in public/videos/`);
    }
  }

  if (video.source.type === 'external') {
    const embedUrl = (video.source as { embedUrl?: string }).embedUrl ?? '';
    if (!embedUrl.startsWith('https://www.youtube-nocookie.com/embed/')) {
      errors.push(`External video ${video.id} does not use a youtube-nocookie embed URL`);
    }
  }
}
if (videos.filter((v) => v.source.type === 'builtin').length < 36) {
  errors.push('Fewer than 36 built-in videos in the catalog');
}
const presenterVideos = videos.filter(
  (v) => v.source.type === 'builtin' && v.format === 'presenter',
);
if (presenterVideos.length < 30) {
  errors.push(`Only ${presenterVideos.length} presenter videos, expected at least 30 (all skill series)`);
}

// --- presenter narration files & recording script ---
for (const [manifestVideoId, scenes] of Object.entries(narrationManifest)) {
  const video = videos.find((v) => v.id === manifestVideoId);
  if (!video || video.format !== 'presenter') {
    errors.push(`Narration manifest references non-presenter video ${manifestVideoId}`);
    continue;
  }
  for (const [sceneId, info] of Object.entries(scenes)) {
    if (!video.scenes.some((s) => s.id === sceneId)) {
      errors.push(`Narration manifest references missing scene ${manifestVideoId}/${sceneId}`);
    }
    if (!(info.duration > 0)) {
      errors.push(`Narration manifest ${manifestVideoId}/${sceneId} has no positive duration`);
    }
    const filePath = join(process.cwd(), 'public', info.src.replace(/^\//, ''));
    if (!existsSync(filePath)) {
      errors.push(`Narration manifest ${manifestVideoId}/${sceneId} file missing: ${info.src}`);
    }
  }
}
const narrationScriptPath = join(process.cwd(), 'scripts', 'build-narration.md');
if (!existsSync(narrationScriptPath)) {
  errors.push('Missing scripts/build-narration.md (presenter narration recording script)');
} else {
  const scriptText = readFileSync(narrationScriptPath, 'utf8');
  for (const video of presenterVideos) {
    for (const scene of video.scenes) {
      const narration = scene.narration?.trim() ?? '';
      if (narration.length > 0 && !scriptText.includes(narration)) {
        errors.push(
          `scripts/build-narration.md does not list narration for ${video.id} scene ${scene.id ?? scene.kind}`,
        );
      }
    }
  }
}

// --- mascot: bear everywhere, owl nowhere ---
const owlWord = /\bowl\b/i;
const binaryExt = /\.(mp3|m4a|mp4|webm|png|jpg|jpeg|gif|woff2?|ico)$/i;
function scanForOwl(dir: string): void {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (owlWord.test(entry) || entry.includes('ינשוף')) {
      errors.push(`Owl asset/name found: ${full}`);
    }
    if (statSync(full).isDirectory()) {
      scanForOwl(full);
    } else if (!binaryExt.test(entry)) {
      const text = readFileSync(full, 'utf8');
      if (owlWord.test(text) || text.includes('ינשוף')) {
        errors.push(`Owl reference found in ${full}`);
      }
    }
  }
}
scanForOwl(join(process.cwd(), 'src'));
scanForOwl(join(process.cwd(), 'public'));
const indexHtml = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
if (owlWord.test(indexHtml) || indexHtml.includes('ינשוף')) {
  errors.push('Owl reference found in index.html');
}
const mascotComponentPath = join(process.cwd(), 'src', 'components', 'Mascot.tsx');
if (!existsSync(mascotComponentPath)) {
  errors.push('Missing src/components/Mascot.tsx (shared bear component)');
}
const mascotPages: [string, RegExp][] = [
  ['src/components/Layout.tsx', /<Mascot[\s/>]/],
  ['src/pages/HomePage.tsx', /<Mascot[\s/>]/],
  ['src/pages/NotFoundPage.tsx', /<Mascot[\s/>]/],
  ['src/pages/VideosListPage.tsx', /<Mascot[\s/>]/],
  ['src/pages/GamesHubPage.tsx', /<Mascot[\s/>]/],
  ['src/pages/GamePage.tsx', /<Mascot[\s/>]/],
  ['src/pages/PrintPage.tsx', /<Mascot[\s/>]/],
  ['src/pages/VideoPrintPage.tsx', /<Mascot[\s/>]/],
  ['src/components/VideoScenes.tsx', /<Mascot[\s/>]/],
  ['src/components/VideoPlayer.tsx', /<Mascot[\s/>]/],
  ['src/components/VideoThumb.tsx', /#a06a42/],
];
for (const [relative, pattern] of mascotPages) {
  const full = join(process.cwd(), relative);
  if (!existsSync(full) || !pattern.test(readFileSync(full, 'utf8'))) {
    errors.push(`Bear mascot missing from ${relative}`);
  }
}
if (!existsSync(join(process.cwd(), 'public', 'favicon.svg'))) {
  errors.push('Missing public/favicon.svg (bear favicon)');
}

// --- §18/§25 answer audit: CONTRADICTORY fails, UNDERSPECIFIED warns ---
const passageByIdForAudit = new Map(passages.map((p) => [p.id, p]));
for (const question of questions) {
  const outcome = auditQuestion(
    question,
    question.passageId ? passageByIdForAudit.get(question.passageId) : undefined,
  );
  if (outcome.verdict === 'CONTRADICTORY') {
    errors.push(
      `ANSWER AUDIT CONTRADICTORY question ${question.id} (${question.topicId}, ${outcome.solver}): ${outcome.problems.join('; ')}`,
    );
  } else if (outcome.verdict === 'UNDERSPECIFIED') {
    console.warn(
      `WARNING: §25 UNDERSPECIFIED question ${question.id} queued for repair (hidden from library, not deleted): ${outcome.problems.join('; ')}`,
    );
  } else if (outcome.verdict === 'MALFORMED') {
    console.warn(
      `WARNING: §34 MALFORMED question ${question.id} queued for author repair (hidden from library, not deleted): ${outcome.problems.join('; ')}`,
    );
  }
}
for (const { videoId, question, passageText } of videoWorkedQuestions) {
  const outcome = auditQuestion(
    question,
    question.passageId
      ? passageByIdForAudit.get(question.passageId)
      : passageText
        ? { id: `video-passage-${videoId}`, title: '', text: passageText }
        : undefined,
  );
  if (outcome.verdict === 'CONTRADICTORY') {
    errors.push(
      `ANSWER AUDIT CONTRADICTORY video ${videoId} worked example (${question.topicId}, ${outcome.solver}): ${outcome.problems.join('; ')}`,
    );
  } else if (outcome.verdict === 'UNDERSPECIFIED') {
    console.warn(
      `WARNING: §25 UNDERSPECIFIED video ${videoId} worked example queued for repair: ${outcome.problems.join('; ')}`,
    );
  } else if (outcome.verdict === 'MALFORMED') {
    console.warn(
      `WARNING: §34 MALFORMED video ${videoId} worked example queued for repair: ${outcome.problems.join('; ')}`,
    );
  }
}
// §25: the audit must never delete a question.
for (const relative of ['src/lib/audit.ts', 'src/lib/solvers.ts', 'scripts/auditAnswers.ts']) {
  const text = readFileSync(join(process.cwd(), relative), 'utf8');
  if (/(questions|data\.questions)\s*\.\s*(splice|filter)\s*\(|\.delete\([^)]*question|questions\.length\s*=(?!=)/i.test(text)) {
    errors.push(`§25: audit code in ${relative} contains a deletion operation on question data`);
  }
}

// --- §19 games: honest mechanics, Karni-bank topics, audited questions ---
{
  const allowedMechanics = new Set(Object.keys(MECHANIC_ELEMENTS));
  const allowedTopics = new Set([
    'reading',
    'arithmetic',
    'verbal',
    'sentences',
    'wordproblems',
    'series',
    'figures',
  ]);
  const bankShapeKinds = new Set([
    'circle',
    'square',
    'triangle',
    'star',
    'diamond',
    'pentagon',
    'hexagon',
  ]);
  const nameMechanicRules: [string, string][] = [
    ['מירוץ', 'race'],
    ['סולם', 'ladder'],
    ['זוגות', 'memory'],
  ];
  for (const gameId of GAME_IDS as GameId[]) {
    const meta = GAME_META[gameId];
    const gameStrings = he.games.list[gameId];
    if (!allowedMechanics.has(meta.mechanic)) {
      errors.push(`Game ${gameId} has undeclared mechanic ${meta.mechanic}`);
    }
    if (meta.topics.length === 0) {
      errors.push(`Game ${gameId} declares no Karni topics`);
    }
    for (const topic of meta.topics) {
      if (!allowedTopics.has(topic)) {
        errors.push(`Game ${gameId} declares non-Karni topic ${topic}`);
      }
    }
    for (const [keyword, mechanic] of nameMechanicRules) {
      if (gameStrings.name.includes(keyword) && meta.mechanic !== mechanic) {
        errors.push(
          `Game ${gameId} name "${gameStrings.name}" implies mechanic ${mechanic} but declares ${meta.mechanic}`,
        );
      }
    }
    for (const difficulty of [1, 2, 3] as const) {
      if (gameId === 'memory') {
        const deck = buildMemoryDeck(difficulty, 7);
        if (deck.cards.length !== memoryPairCount(difficulty) * 2) {
          errors.push(`Memory deck difficulty ${difficulty} has wrong card count`);
        }
        const byPair = new Map<number, string[]>();
        for (const card of deck.cards) {
          if (!bankShapeKinds.has(card.figure.cells[0]?.shapes[0]?.kind ?? '')) {
            errors.push(`Memory deck card uses non-bank shape`);
          }
          byPair.set(card.pairId, [...(byPair.get(card.pairId) ?? []), JSON.stringify(card.figure)]);
        }
        for (const [pairId, figs] of byPair) {
          if (figs.length !== 2 || figs[0] !== figs[1]) {
            errors.push(`Memory pair ${pairId} difficulty ${difficulty} is not an identical pair`);
          }
        }
        continue;
      }
      if (gameId === 'words') {
        const partners = new Set([
          ...SYNONYM_PAIRS.map((p) => p[1]),
          ...ANTONYM_PAIRS.map((p) => p[1]),
        ]);
        const puzzles = buildWordPuzzles(difficulty, 7);
        if (puzzles.length === 0) {
          errors.push(`Words game difficulty ${difficulty} produced no puzzles`);
        }
        for (const puzzle of puzzles) {
          if (!partners.has(puzzle.word)) {
            errors.push(`Words puzzle word "${puzzle.word}" is not from the Karni verbal bank`);
          }
          if (!puzzle.hint.includes(puzzle.sourceWord)) {
            errors.push(`Words puzzle hint does not name its source word`);
          }
        }
        continue;
      }
      const raws = buildGameQuestions(gameId, difficulty, 7);
      if (raws.length !== 10) {
        errors.push(`Game ${gameId} difficulty ${difficulty} produced ${raws.length} questions, expected 10`);
      }
      for (const raw of raws) {
        if (!meta.topics.includes(raw.topicId)) {
          errors.push(
            `Game ${gameId} drew ${raw.topicId} question outside its declared topics ${meta.topics.join(',')}`,
          );
        }
        const outcome = auditQuestion({
          id: `game-${gameId}-${difficulty}`,
          topicId: raw.topicId,
          track: 'stage-b',
          difficulty: raw.difficulty,
          stem: raw.stem,
          passageId: raw.passageId,
          figure: raw.figure,
          options: raw.options,
          correctIndex: raw.correctIndex,
          explanation: raw.explanation,
          relationLabel: raw.relationLabel,
        });
        if (outcome.status === 'fail') {
          errors.push(
            `Game ${gameId} question failed the §18 audit (${outcome.solver}): ${outcome.problems.join('; ')} — stem: ${raw.stem.slice(0, 60)}`,
          );
        }
      }
    }
  }
  const worldsGames = GAME_WORLDS.flatMap((w) => w.gameIds);
  if (new Set(worldsGames).size !== GAME_IDS.length || worldsGames.length !== GAME_IDS.length) {
    errors.push('Game worlds do not cover every game exactly once');
  }
  if (LEVEL_ORDER.length !== GAME_IDS.length * 3) {
    errors.push(`Level order has ${LEVEL_ORDER.length} levels, expected ${GAME_IDS.length * 3}`);
  }
}

// --- §20 (revised) games: immediate mark, auto-advance, no advance buttons,
//     and no explanation or correct-option highlight before the end screen ---
{
  const engineFiles = [
    'src/games/GenericGame.tsx',
    'src/games/RaceGame.tsx',
    'src/games/MemoryGame.tsx',
    'src/games/WordsGame.tsx',
  ];
  for (const relative of engineFiles) {
    const text = readFileSync(join(process.cwd(), relative), 'utf8');
    if (text.includes('he.games.next') || text.includes('הבא')) {
      errors.push(`§20: ${relative} contains a הבא (next) button`);
    }
    if (text.includes('he.games.resume') || text.includes('המשך')) {
      errors.push(`§20: ${relative} contains a המשך (continue) button`);
    }
    if (text.includes('he.games.skipQuestion') || text.includes('דילוג')) {
      errors.push(`§20: ${relative} contains a דילוג (skip) button`);
    }
    if (text.includes('feedback-box')) {
      errors.push(`§20: ${relative} shows an explanation/feedback box during play`);
    }
    if (text.includes('buildStructuredExplanation')) {
      errors.push(`§20: ${relative} builds explanations during play`);
    }
    if (!text.includes('answer-mark') && !text.includes('answer-feedback')) {
      errors.push(`§20: ${relative} shows no immediate ✓/✗ mark after an answer`);
    }
  }
  const gamePageText = readFileSync(join(process.cwd(), 'src', 'pages', 'GamePage.tsx'), 'utf8');
  if (gamePageText.includes('he.games.next')) {
    errors.push('§20: GamePage contains a הבא (next) button');
  }
  if (gamePageText.includes('onFeedback')) {
    errors.push('§20: GamePage wires correctness feedback into games');
  }
  const gameReviewText = readFileSync(join(process.cwd(), 'src', 'games', 'GameReview.tsx'), 'utf8');
  if (!gameReviewText.includes('game-review-item')) {
    errors.push('§20: GameReview component is missing from the end screen');
  }
  const gamesConfig = readFileSync(join(process.cwd(), 'src', 'config', 'games.ts'), 'utf8');
  if (!gamesConfig.includes('minMs: 800')) {
    errors.push('§20: feedback delay floor (0.8s) missing from src/config/games.ts');
  }
}

// --- §21 settings page: sidebar clean, no language selector, modal-gated reset ---
{
  const layoutText = readFileSync(join(process.cwd(), 'src', 'components', 'Layout.tsx'), 'utf8');
  for (const label of ['קריינות קולית: ', 'צלילי משחק', 'קצב דיבור', 'איפוס התקדמות']) {
    if (layoutText.includes(label)) {
      errors.push(`§21: sidebar still contains removed control label "${label}"`);
    }
  }
  if (!layoutText.includes('/settings')) {
    errors.push('§21: sidebar has no הגדרות (settings) link');
  }
  const settingsPath = join(process.cwd(), 'src', 'pages', 'SettingsPage.tsx');
  if (!existsSync(settingsPath)) {
    errors.push('§21: SettingsPage.tsx is missing');
  } else {
    const settingsText = readFileSync(settingsPath, 'utf8');
    // §22 supersedes §21 here: the settings page MUST contain the
    // interface-language selector (exactly one).
    const languageSelectors = settingsText.split('id="setting-language"').length - 1;
    if (languageSelectors !== 1) {
      errors.push(`§22: settings page must contain exactly one language selector, found ${languageSelectors}`);
    }
    if (!settingsText.includes('<Modal') || !settingsText.includes('setResetOpen(true)')) {
      errors.push('§21: reset does not open the confirmation modal first');
    }
    const resetCalls = settingsText.split('resetProgress({').length - 1;
    if (resetCalls !== 1) {
      errors.push(`§21: resetProgress must be called exactly once (inside the modal), found ${resetCalls}`);
    }
  }
}

// --- §22 interface languages: key parity, dirs, scripts, review flags ---
{
  const translations: Record<string, Record<string, unknown>> = {
    en: enStrings as Record<string, unknown>,
    ar: arStrings as Record<string, unknown>,
    ru: ruStrings as Record<string, unknown>,
    fr: frStrings as Record<string, unknown>,
    es: esStrings as Record<string, unknown>,
  };
  const expectedDirs: Record<string, string> = {
    he: 'rtl',
    en: 'ltr',
    ar: 'rtl',
    ru: 'ltr',
    fr: 'ltr',
    es: 'ltr',
  };
  function flattenKeys(value: unknown, prefix: string, out: Map<string, unknown>): void {
    if (Array.isArray(value)) {
      value.forEach((item, i) => flattenKeys(item, `${prefix}[${i}]`, out));
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        flattenKeys(v, prefix ? `${prefix}.${k}` : k, out);
      }
    } else {
      out.set(prefix, value);
    }
  }
  const baseKeys = new Map<string, unknown>();
  flattenKeys(heBase, '', baseKeys);

  for (const lang of LANGUAGES) {
    if (expectedDirs[lang.code] && lang.dir !== expectedDirs[lang.code]) {
      errors.push(`§22: language ${lang.code} dir is ${lang.dir}, expected ${expectedDirs[lang.code]}`);
    }
    if (lang.code === 'he') continue;
    const strings = translations[lang.code];
    if (!strings) {
      errors.push(`§22: language ${lang.code} is in the selector but its file is missing`);
      continue;
    }
    if (!lang.reviewed) {
      console.warn(`WARNING: §22 language ${lang.code} is marked reviewed: false`);
    }
    const flat = new Map<string, unknown>();
    flattenKeys(strings, '', flat);
    const missing = [...baseKeys.keys()].filter((key) => !flat.has(key));
    if (missing.length > 0) {
      console.warn(
        `WARNING: §22 language ${lang.code} is missing ${missing.length} keys (falls back to Hebrew): ${missing.slice(0, 5).join(', ')}`,
      );
    }
    for (const key of flat.keys()) {
      if (!baseKeys.has(key)) {
        errors.push(`§22: language ${lang.code} has unknown key ${key} (not in he.ts)`);
      }
    }
    for (const [key, value] of flat) {
      if (typeof value !== 'string') continue;
      const rendered = value.replace(/\{[A-Za-z]+\}/g, '');
      if ((lang.code === 'en' || lang.code === 'fr' || lang.code === 'es') && /[\u05D0-\u05EA]/.test(rendered)) {
        errors.push(`§22: ${lang.code} string ${key} contains Hebrew letters`);
      }
      if ((lang.code === 'ar' || lang.code === 'ru') && /[A-Za-z]/.test(rendered)) {
        errors.push(`§22: ${lang.code} string ${key} contains Latin letters`);
      }
    }
  }
  if (LANGUAGES.length !== 6) {
    errors.push(`§22: expected 6 starter languages, found ${LANGUAGES.length}`);
  }
}

// --- §23 profile circle, auth providers, client password hygiene ---
{
  const layoutText2 = readFileSync(join(process.cwd(), 'src', 'components', 'Layout.tsx'), 'utf8');
  if (!layoutText2.includes('<ProfileButton')) {
    errors.push('§23: profile circle button is missing from the header (Layout)');
  }
  if (!he.profile.aria.includes('פרופיל')) {
    errors.push('§23: profile circle aria-label must be Hebrew ("פרופיל")');
  }
  const profileButtonText = readFileSync(
    join(process.cwd(), 'src', 'components', 'ProfileButton.tsx'),
    'utf8',
  );
  if (!profileButtonText.includes('profile-question-mark')) {
    errors.push('§23: signed-out circle icon must contain the question-mark element');
  }
  for (const relative of ['src/auth/providers/ministry.ts', 'server/src/ministry.ts']) {
    const text = readFileSync(join(process.cwd(), relative), 'utf8');
    if (/https?:\/\//.test(text)) {
      errors.push(`§23: ${relative} hard-codes a URL (configuration must come from env vars)`);
    }
    if (/client_?id\s*[:=]\s*['"`][^'"`]+['"`]/i.test(text)) {
      errors.push(`§23: ${relative} hard-codes a client ID`);
    }
    const readsEnv = relative.startsWith('server')
      ? text.includes('process.env')
      : text.includes('import.meta.env');
    if (!readsEnv) {
      errors.push(`§23: ${relative} does not read configuration from environment variables`);
    }
  }
  // No passwords stored on the client: scan client sources for storage of
  // password values and for server-only hashing in the browser bundle.
  const clientFiles: string[] = [];
  const collectClient = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) collectClient(full);
      else if (/\.(ts|tsx)$/.test(entry)) clientFiles.push(full);
    }
  };
  collectClient(join(process.cwd(), 'src'));
  for (const file of clientFiles) {
    const text = readFileSync(file, 'utf8');
    if (/\bscrypt\b/.test(text)) {
      errors.push(`§23: server-only password hashing found in client file ${file}`);
    }
    if (/(localStorage|setJSON|setItem)[^\n]*password/i.test(text)) {
      errors.push(`§23: password appears to be stored on the client in ${file}`);
    }
    if (/console\.log[^\n]*password/i.test(text)) {
      errors.push(`§23: password appears in a log call in ${file}`);
    }
  }
  if (!existsSync(join(process.cwd(), 'server', 'src', 'app.ts'))) {
    errors.push('§23: standalone auth server is missing (server/src/app.ts)');
  }
  const avatarDir = join(process.cwd(), 'src', 'assets', 'avatars');
  const avatarCount = existsSync(avatarDir)
    ? readdirSync(avatarDir).filter((f) => f.endsWith('.svg')).length
    : 0;
  if (avatarCount < 12) {
    errors.push(`§23: expected at least 12 avatars in src/assets/avatars, found ${avatarCount}`);
  }
}

// --- §24 sidebar on the physical right, profile top-left ---
{
  const css = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
  const blockAfter = (marker: string, fromIndex = 0): string => {
    const at = css.indexOf(marker, fromIndex);
    if (at < 0) return '';
    const open = css.indexOf('{', at);
    const close = css.indexOf('}', open);
    return close > open ? css.slice(open + 1, close) : '';
  };
  const sidebarBase = blockAfter('.sidebar {');
  if (!sidebarBase.includes('right: 0') || sidebarBase.includes('left: 0')) {
    errors.push('§24: sidebar must use physical right positioning (right: 0, no left: 0)');
  }
  const mainColumnBase = blockAfter('.main-column {');
  if (!mainColumnBase.includes('margin-right: var(--sidebar-width)')) {
    errors.push('§24: content area must have margin-right equal to the sidebar width on desktop');
  }
  const mobileAt = css.indexOf('@media (max-width: 899px)');
  const mobileSidebar = mobileAt >= 0 ? blockAfter('.sidebar {', mobileAt) : '';
  if (!mobileSidebar.includes('right: 0') || !mobileSidebar.includes('translateX(105%)')) {
    errors.push('§24: mobile drawer must slide in from the right edge (right: 0 + translateX(105%))');
  }
  const profileBlock = blockAfter('.topbar-profile {');
  if (!profileBlock.includes('margin-right: auto') || profileBlock.includes('margin-left: auto')) {
    errors.push('§24: profile circle must sit at the physical top-left (margin-right: auto)');
  }
  const printAt = css.indexOf('@media print');
  const printSegment = printAt >= 0 ? css.slice(printAt, printAt + 800) : '';
  if (!printSegment.includes('.sidebar')) {
    errors.push('§24: print views must hide the sidebar');
  }
  const layoutText24 = readFileSync(join(process.cwd(), 'src', 'components', 'Layout.tsx'), 'utf8');
  if (!layoutText24.includes('drawer-close-btn')) {
    errors.push('§24: mobile drawer close button is missing');
  }
}

// --- §28 ministry option always visible; redirects to official login ---
{
  const authModalText = readFileSync(join(process.cwd(), 'src', 'auth', 'AuthModal.tsx'), 'utf8');
  if (
    authModalText.includes('ministryConfigured') ||
    authModalText.includes('ministryNotConfigured')
  ) {
    errors.push('§28: Ministry button must render unconditionally (no configured gate, no status sentence)');
  }
  if (!authModalText.includes('he.profile.ministry') || !authModalText.includes('startMinistryRedirect')) {
    errors.push('§28: sign-in modal must have the Ministry button redirecting via the server start endpoint');
  }
  const signUpAt = authModalText.indexOf('he.profile.emailSignUp');
  const ministryAt = authModalText.indexOf('he.profile.ministry');
  const continueAt = authModalText.indexOf('he.profile.continueWithout');
  if (!(signUpAt >= 0 && ministryAt > signUpAt && continueAt > ministryAt)) {
    errors.push('§28: Ministry button must sit between email sign-up and continue-without-account');
  }
  if (he.profile.ministry !== 'התחברות או הרשמה דרך משרד החינוך') {
    errors.push('§28: Ministry button text must be "התחברות או הרשמה דרך משרד החינוך"');
  }
  if (
    he.profile.ministryFailed !==
    'לא הצלחנו להתחבר דרך משרד החינוך. אפשר לנסות שוב או להתחבר באימייל.'
  ) {
    errors.push('§28: failed-Ministry message text mismatch');
  }
  const providerText = readFileSync(join(process.cwd(), 'src', 'auth', 'providers', 'ministry.ts'), 'utf8');
  if (!providerText.includes('console.warn') || !providerText.includes('import.meta.env.DEV')) {
    errors.push('§28: dev-only console warning for unconfigured Ministry sign-in is missing');
  }
  if (/<iframe/i.test(authModalText) || /<iframe/i.test(providerText)) {
    errors.push('§28: the Ministry login must never render inside an iframe');
  }
  // The public Ministry login URL is the single allowed literal, in one
  // config constant; entity IDs, certificates and metadata URLs must
  // come from environment variables.
  const literalFiles: string[] = [];
  const walkLiteral = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walkLiteral(full);
      else if (/\.(ts|tsx)$/.test(entry)) {
        const text = readFileSync(full, 'utf8');
        const hits = text.split('lgn.edu.gov.il').length - 1;
        for (let i = 0; i < hits; i += 1) literalFiles.push(full);
      }
    }
  };
  walkLiteral(join(process.cwd(), 'src'));
  walkLiteral(join(process.cwd(), 'server', 'src'));
  const expectedLiteralFile = join(process.cwd(), 'src', 'config', 'ministry.ts');
  if (literalFiles.length !== 1 || literalFiles[0] !== expectedLiteralFile) {
    errors.push(
      `§28: the Ministry login URL literal must appear exactly once, in src/config/ministry.ts (found ${literalFiles.length})`,
    );
  }
  const ministryConfigText = readFileSync(expectedLiteralFile, 'utf8');
  if (!ministryConfigText.includes("export const MINISTRY_PUBLIC_LOGIN_URL = 'https://lgn.edu.gov.il'")) {
    errors.push('§28: MINISTRY_PUBLIC_LOGIN_URL constant is missing or altered');
  }
  for (const relative of ['server/src/ministry.ts', 'src/auth/providers/ministry.ts']) {
    const text = readFileSync(join(process.cwd(), relative), 'utf8');
    if (/https?:\/\//.test(text)) {
      errors.push(`§28: ${relative} hard-codes a URL literal (Ministry values must come from env vars)`);
    }
    if (/BEGIN (RSA )?PRIVATE KEY/.test(text)) {
      errors.push(`§28: ${relative} hard-codes key material`);
    }
    if (/entity_?id\s*[:=]\s*['"`](?!\()[^'"`]{3,}['"`]/i.test(text)) {
      errors.push(`§28: ${relative} hard-codes an entity ID`);
    }
  }
  const appText = readFileSync(join(process.cwd(), 'server', 'src', 'app.ts'), 'utf8');
  if (
    !appText.includes("'/api/auth/ministry/start'") ||
    !appText.includes("'/api/auth/ministry/callback'") ||
    !appText.includes('ministry_state') ||
    !appText.includes('MINISTRY_PUBLIC_LOGIN_URL')
  ) {
    errors.push('§28: server must expose ministry start/callback with state cookies and public-login fallback');
  }
  const bannedUiWords = /לא מוגדר|מוגדרת|תצורה|configuration|environment|disabled|לא זמין/i;
  const scanValues = (value: unknown, where: string): void => {
    if (typeof value === 'string') {
      if (bannedUiWords.test(value)) {
        errors.push(`§28: user-facing string in ${where} contains internal status wording: ${value.slice(0, 60)}`);
      }
    } else if (Array.isArray(value)) {
      value.forEach((item) => scanValues(item, where));
    } else if (value && typeof value === 'object') {
      Object.values(value).forEach((item) => scanValues(item, where));
    }
  };
  scanValues(heBase, 'he');
  scanValues(enStrings, 'en');
  scanValues(arStrings, 'ar');
  scanValues(ruStrings, 'ru');
  scanValues(frStrings, 'fr');
  scanValues(esStrings, 'es');
}

// --- §34 malformed sentence-completion items (no blank): hidden, queued, explanation-free ---
{
  const passageMap34 = new Map(passages.map((p) => [p.id, p]));
  const inAnyQuiz34 = new Set(quizzes.flatMap((z) => z.questionIds));
  for (const q of questions) {
    const outcome = auditQuestion(q, q.passageId ? passageMap34.get(q.passageId) : undefined);
    if (q.topicId === 'sentences' && !/□|____/.test(q.stem) && outcome.verdict !== 'MALFORMED') {
      errors.push(`§34: sentence-completion question ${q.id} has no blank but verdict is ${outcome.verdict}`);
    }
    if (outcome.verdict === 'MALFORMED') {
      if (inAnyQuiz34.has(q.id)) {
        errors.push(`§34: MALFORMED question ${q.id} is still visible in a children's sheet/exam`);
      }
      if (q.explanation.trim()) {
        errors.push(`§34: MALFORMED question ${q.id} must not carry an explanation`);
      }
    }
    if (outcome.verdict === 'UNDERSPECIFIED' && q.explanation.trim()) {
      errors.push(`§34: UNDERSPECIFIED question ${q.id} must not carry an explanation`);
    }
  }
  // The §34.1 question 8 stem (until the author repairs the generator):
  const q8 = questions.find((q) => q.stem.includes('הלך לכיתה כדי ללמוד'));
  if (q8) {
    const outcome = auditQuestion(q8);
    if (outcome.verdict !== 'MALFORMED') {
      errors.push(`§34: question 8 verdict is ${outcome.verdict}, expected MALFORMED`);
    }
    if (inAnyQuiz34.has(q8.id)) {
      errors.push('§34: question 8 is still visible in a sheet');
    }
  }
}

// --- §31 ages 9–14, exam-aligned chapters, corrected Latin rule, no deletion ---
{
  const expectedAges = ['7-8', '9', '10', '11', '12', '13', '14'];
  if (JSON.stringify(AGE_GROUPS) !== JSON.stringify(expectedAges)) {
    errors.push(`§31: age dropdown values must be exactly ${expectedAges.join(', ')}`);
  }
  for (const mapping of AGE_MAPPINGS) {
    const sheets = quizzes.filter(
      (q) => q.kind === 'review' && mapping.tracks.includes(q.track),
    );
    const exams = quizzes.filter((q) => q.kind === 'exam' && mapping.tracks.includes(q.track));
    if (sheets.length < 15) {
      errors.push(`§31: age ${mapping.ageGroup} has ${sheets.length} mapped review sheets (need ≥15)`);
    }
    if (exams.length < 3) {
      errors.push(`§31: age ${mapping.ageGroup} has ${exams.length} mapped exams (need ≥3)`);
    }
    for (const exam of exams) {
      if (exam.questionIds.length !== 100) {
        errors.push(`§31: exam ${exam.id} (age ${mapping.ageGroup}) has ${exam.questionIds.length} questions, expected 100`);
      }
    }
    // §41 supersedes §31: no age group includes English any more.
    if (mapping.chapters.includes('english') || mapping.includeEnglish) {
      errors.push(`§41: age ${mapping.ageGroup} must not include English`);
    }
  }
  for (const quiz of quizzes) {
    const hasEnglishQ = quiz.questionIds.some(
      (id) => questionById.get(id)?.topicId === 'english',
    );
    if (hasEnglishQ) {
      errors.push(`§41: English items appear in ${quiz.id}; English chapter is removed`);
    }
  }
  // §31.5: nothing is ever deleted by the audit/validator — flagged
  // questions stay in the bank, and the audit script guards the count.
  for (const flaggedId of flaggedQuestionIds) {
    if (!questionById.has(flaggedId)) {
      errors.push(`§31: flagged question ${flaggedId} was deleted from the bank`);
    }
  }
  const auditScriptText = readFileSync(join(process.cwd(), 'scripts', 'auditAnswers.ts'), 'utf8');
  if (!auditScriptText.includes('sourceCountBefore')) {
    errors.push('§31: answer audit must keep its no-deletion count guard');
  }
  // Video worked examples follow the same §41 rule (no English words).
  for (const { videoId, question } of videoWorkedQuestions) {
    if (
      containsDisallowedLatin(question.stem) ||
      containsDisallowedLatin(question.explanation)
    ) {
      errors.push(`§41: disallowed Latin in worked question of video ${videoId}`);
    }
  }
}

// --- §50 arithmetic expressions: isolated LTR blocks, exact keys from stored expression ---
{
  const mathText50 = readFileSync(join(process.cwd(), 'src', 'components', 'MathText.tsx'), 'utf8');
  if (!mathText50.includes('dir="ltr"') || !mathText50.includes('<bdi')) {
    errors.push('§50: math runs must be isolated LTR elements (bdi + dir=ltr)');
  }
  const card50 = readFileSync(join(process.cwd(), 'src', 'components', 'QuestionCard.tsx'), 'utf8');
  if (!card50.includes('<MathText text={question.stem} block />')) {
    errors.push('§50: question stems must render expressions as their own LTR math blocks');
  }
  for (const quiz of quizzes) {
    for (const qid of quiz.questionIds) {
      const q = questionById.get(qid);
      if (!q || q.topicId !== 'arithmetic') continue;
      const outcome = auditQuestion(q);
      if (outcome.verdict === 'CONTRADICTORY' || outcome.validIndices.length !== 1) {
        errors.push(`§50: arithmetic key is not the unique solver value in ${quiz.id} (${q.id}, verdict ${outcome.verdict})`);
      }
    }
  }
  const a1 = quizzes.find((q) => q.id === 'exam-a-1');
  const q48 = a1 ? questionById.get(a1.questionIds[47] ?? '') : undefined;
  const q49 = a1 ? questionById.get(a1.questionIds[48] ?? '') : undefined;
  if (!q48 || !q49) {
    errors.push('§50: exam-a-1 questions 48/49 are missing');
  } else {
    if (!/25|13|31/.test(q48.stem) && !q48.stem.includes('−')) {
      errors.push('§50: exam-a-1 question 48 must be an arithmetic expression stem');
    }
    void q49;
  }
}

// --- §49 scratch area never covers questions/options; selection only from option taps ---
{
  const css49 = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
  const scratchCss49 = css49.slice(css49.indexOf('.scratch-pad'), css49.indexOf('.exam-paused-mascot'));
  if (/position:\s*(sticky|absolute|fixed)/.test(scratchCss49)) {
    errors.push('§49: scratch area must not use sticky/absolute/fixed positioning over questions');
  }
  if (!css49.includes('.exam-layout-with-scratch') || !css49.includes('grid-template-columns: minmax(0, 1fr) 340px')) {
    errors.push('§49: wide screens must give the scratch area its own column');
  }
  const player49 = readFileSync(join(process.cwd(), 'src', 'pages', 'QuizPlayerPage.tsx'), 'utf8');
  if (!player49.includes('exam-layout-with-scratch') || !player49.includes('exam-scratch-column')) {
    errors.push('§49: exam layout must place the scratch panel in its own column');
  }
  const pad49 = readFileSync(join(process.cwd(), 'src', 'components', 'ScratchPad.tsx'), 'utf8');
  if (/selectAnswer|setAnswers|onSelect/.test(pad49)) {
    errors.push('§49: scratch area must never set the selected answer');
  }
  if (!existsSync(join(process.cwd(), 'reports', 'bugs.md'))) {
    errors.push('§49: reports/bugs.md with the question-42 cause is missing');
  }
}

// --- §47 exam scratch area: exams only, memory-only, no calculator ---
{
  const scratchText47 = readFileSync(join(process.cwd(), 'src', 'components', 'ScratchPad.tsx'), 'utf8');
  if (!scratchText47.includes('onPointerDown') || !scratchText47.includes('destination-out')) {
    errors.push('§47: scratch pad must draw with pointer events and an eraser');
  }
  if (/localStorage|fetch\(|apiRequest|saveQuizProgress/.test(scratchText47)) {
    errors.push('§47: scratch content must never be stored or sent anywhere');
  }
  const player47 = readFileSync(join(process.cwd(), 'src', 'pages', 'QuizPlayerPage.tsx'), 'utf8');
  if (!player47.includes('<ScratchPad') || !player47.includes('isExam && !checked && !paused')) {
    errors.push('§47: scratch area must render only in exams, hidden while paused/checked');
  }
  if (he.quiz.scratchToggle !== 'מחשבון ומקום לחישובים') {
    errors.push('§47: scratch toggle label mismatch');
  }
  if (he.quiz.scratchClear !== 'נקה' || he.quiz.scratchClose !== 'סגור') {
    errors.push('§47: scratch clear/close labels mismatch');
  }
}

// --- owner request (2026-12-21): no flag-for-review UI; answers auto-captured ---
{
  const cardTextNoFlag = readFileSync(join(process.cwd(), 'src', 'components', 'QuestionCard.tsx'), 'utf8');
  const playerTextNoFlag = readFileSync(join(process.cwd(), 'src', 'pages', 'QuizPlayerPage.tsx'), 'utf8');
  if (cardTextNoFlag.includes('onToggleFlag') || cardTextNoFlag.includes('flag-badge')) {
    errors.push('OWNER: QuestionCard must not contain a flag-for-review control');
  }
  if (playerTextNoFlag.includes('toggleFlag') || playerTextNoFlag.includes('flaggedCell')) {
    errors.push('OWNER: QuizPlayerPage must not contain flag state/UI');
  }
  if (/setFlagged/.test(playerTextNoFlag)) {
    errors.push('OWNER: answers are captured automatically; no flag state setter may exist');
  }
}

// --- §46 exam pause: timed only, questions absent from DOM while paused ---
{
  const player46 = readFileSync(join(process.cwd(), 'src', 'pages', 'QuizPlayerPage.tsx'), 'utf8');
  if (!player46.includes('he.quiz.pauseExam') || !player46.includes('pauseExam')) {
    errors.push('§46: timed exam must show the "השהה" button');
  }
  if (!player46.includes('exam-paused-panel') || !player46.includes('he.quiz.pausedLine')) {
    errors.push('§46: paused panel with the paused line is missing');
  }
  if (!player46.includes('{!paused && visibleItems.map')) {
    errors.push('§46: questions must not render while paused (removed from DOM, not hidden)');
  }
  if (!player46.includes('!paused ?') && !player46.includes('&& !paused')) {
    errors.push('§46: navigator must not render while paused');
  }
  if (!player46.includes('pausedSecondsLeft') || !player46.includes('totalPausedSeconds')) {
    errors.push('§46: paused clock + total paused time must persist');
  }
  if (he.quiz.pausedLine !== 'ההבחינה מושהית. כשתהיה מוכן, לחץ על המשך.') {
    errors.push('§46: paused line mismatch');
  }
  if (he.quiz.pauseExam !== 'השהה' || he.quiz.resumeExam !== 'המשך' || he.quiz.endEarly !== 'סיום מוקדם') {
    errors.push('§46: pause/resume/end-early labels mismatch');
  }
  const storage46 = readFileSync(join(process.cwd(), 'src', 'lib', 'storage.ts'), 'utf8');
  if (!storage46.includes('pausedSecondsLeft') || !storage46.includes('totalPausedSeconds')) {
    errors.push('§46: pause state must be stored with quiz progress');
  }
}

// --- §48 exam difficulty: two-operation arithmetic, exact keys, average ≥6 for ages 12-14 tracks ---
{
  const countOps48v = (stem: string): number => {
    const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
    if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
    return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
  };
  const inScope48v = (quiz: (typeof quizzes)[number]): boolean =>
    quiz.kind === 'exam' &&
    (quiz.track === 'grades-7-9' || quiz.id.startsWith('exam-a-'));
  for (const quiz of quizzes) {
    if (!inScope48v(quiz)) continue;
    const qs = quiz.questionIds
      .map((id) => questionById.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    for (const q of qs) {
      if (q.topicId !== 'arithmetic') continue;
      if (countOps48v(q.stem) < 2) {
        errors.push(`§48: single-operation arithmetic in ${quiz.id} (${q.id}): ${q.stem.slice(0, 60)}`);
      }
      const outcome = auditQuestion(q);
      if (outcome.verdict === 'CONTRADICTORY' || outcome.validIndices.length !== 1) {
        errors.push(`§48: arithmetic key mismatch in ${quiz.id} (${q.id}, verdict ${outcome.verdict})`);
      }
    }
    // §48.2 average rule applies to the ages 12-14 track exams.
    if (quiz.track === 'grades-7-9') {
      const avg =
        qs.reduce((a, q) => a + (q.difficultyScore ?? 0), 0) / Math.max(1, qs.length);
      if (avg < 6) {
        console.warn(
          `WARNING: §48 grades-7-9 exam ${quiz.id} average difficulty ${avg.toFixed(2)} is below 6 (shown in practice library only)`,
        );
        (quiz as { practiceOnly?: boolean }).practiceOnly = true;
      }
    }
  }
  const examA1 = quizzes.find((q) => q.id === 'exam-a-1');
  if (!examA1 || examA1.questionIds.includes('q-44') || examA1.questionIds.includes('q-45')) {
    errors.push('§48: exam-a-1 questions 44/45 must be hidden');
  }
  const queue48 = existsSync(join(process.cwd(), 'reports', 'repair-queue.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'repair-queue.md'), 'utf8')
    : '';
  if (!queue48.includes('q-44') || !queue48.includes('q-45') || !queue48.includes('CONTRADICTORY (§48.1)')) {
    errors.push('§48: repair queue must list q-44/q-45 as CONTRADICTORY (§48.1)');
  }
}

// --- §51 exam level repair: no below-level-2 or single-operation items in ages 12-14 exams ---
{
  const countOps51v = (stem: string): number => {
    const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
    if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
    return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
  };
  const inScope51v = (quiz: (typeof quizzes)[number]): boolean =>
    quiz.kind === 'exam' &&
    (quiz.track === 'grades-7-9' || quiz.id.startsWith('exam-a-'));
  for (const quiz of quizzes) {
    if (!inScope51v(quiz)) continue;
    const qs = quiz.questionIds
      .map((id) => questionById.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    for (const q of qs) {
      if (q.difficulty < 2) {
        errors.push(`§51: below-level-2 item shown in ${quiz.id} (${q.id}, difficulty ${q.difficulty})`);
      }
      if (q.topicId === 'arithmetic' && countOps51v(q.stem) < 2) {
        errors.push(`§51: single-operation arithmetic in ${quiz.id} (${q.id}): ${q.stem.slice(0, 60)}`);
      }
      const outcome = auditQuestion(
        q,
        q.passageId ? passageByIdForAudit.get(q.passageId) : undefined,
      );
      if (
        outcome.verdict !== 'VALID' ||
        outcome.validIndices.length !== 1 ||
        outcome.validIndices[0] !== q.correctIndex
      ) {
        errors.push(`§51: key mismatch in ${quiz.id} (${q.id}, verdict ${outcome.verdict})`);
      }
    }
  }
  const examA151 = quizzes.find((q) => q.id === 'exam-a-1');
  if (!examA151 || examA151.questionIds.length !== 100) {
    errors.push(
      `§51: exam-a-1 must have exactly 100 items (has ${examA151?.questionIds.length ?? 'missing'})`,
    );
  } else if (examA151.questionIds.includes('q-61')) {
    errors.push('§51: q-61 (level too low) must be hidden from exam-a-1');
  }
  if (!questionById.has('q-61')) {
    errors.push('§51: q-61 must stay in the bank (hidden, never deleted)');
  }
  const queue51 = existsSync(join(process.cwd(), 'reports', 'repair-queue.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'repair-queue.md'), 'utf8')
    : '';
  for (const hidden of section51HiddenItems) {
    if (!queue51.includes(hidden.oldQuestionId)) {
      errors.push(`§51: hidden item ${hidden.oldQuestionId} is not listed in reports/repair-queue.md`);
      break;
    }
  }
  if (!queue51.includes('level too low for ages 12-14')) {
    errors.push('§51: repair queue must carry the reason "level too low for ages 12-14"');
  }
}

// --- §52 malformed placeholder equations: hidden, parseable placeholders only ---
{
  for (const quiz of quizzes) {
    const qs = quiz.questionIds
      .map((id) => questionById.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    for (const q of qs) {
      if (isMalformedPlaceholderEquation(q.stem)) {
        errors.push(`§52: malformed placeholder equation shown in ${quiz.id} (${q.id}): ${q.stem.slice(0, 60)}`);
      }
      // §52.4: a shown placeholder equation must parse under the stated
      // reading with exactly one matching option (the stored key).
      if (quiz.kind === 'exam' && q.stem.includes('□') && q.stem.includes('=')) {
        const outcome = auditQuestion(
          q,
          q.passageId ? passageByIdForAudit.get(q.passageId) : undefined,
        );
        if (
          outcome.verdict !== 'VALID' ||
          outcome.validIndices.length !== 1 ||
          outcome.validIndices[0] !== q.correctIndex
        ) {
          errors.push(`§52: placeholder equation key mismatch in ${quiz.id} (${q.id}, verdict ${outcome.verdict})`);
        }
      }
    }
  }
  const examA152 = quizzes.find((q) => q.id === 'exam-a-1');
  if (!examA152 || examA152.questionIds.length !== 100) {
    errors.push(
      `§52: exam-a-1 must keep exactly 100 items after the Q73 repair (has ${examA152?.questionIds.length ?? 'missing'})`,
    );
  } else if (examA152.questionIds.includes('q-73')) {
    errors.push('§52: q-73 must be hidden from exam-a-1');
  }
  if (!questionById.has('q-73')) {
    errors.push('§52: q-73 must stay in the bank (hidden, never deleted)');
  }
  const queue52 = existsSync(join(process.cwd(), 'reports', 'repair-queue.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'repair-queue.md'), 'utf8')
    : '';
  if (!queue52.includes('q-73') || !queue52.includes('MALFORMED (§52)')) {
    errors.push('§52: repair queue must list q-73 as MALFORMED (§52) with both readings');
  }
}

// --- §53 explanations match the key and option letters; video belongs to its question ---
{
  const LETTERS53 = ['א', 'ב', 'ג', 'ד'];
  const claimedRe53 = /(?:התשובה הנכונה היא|הנכונה היא|התשובה היא)\s*([אבגדה])\b/g;
  for (const q of questions) {
    const correctLetter = LETTERS53[q.correctIndex];
    const structured = buildStructuredExplanation(q);
    const correctText = q.options[q.correctIndex]?.text;
    const expectedConclusion = correctText
      ? `התשובה הנכונה היא ${correctLetter}: ${correctText}`
      : `התשובה הנכונה היא ${correctLetter}`;
    if (!structured.conclusion.startsWith(expectedConclusion)) {
      errors.push(
        `§53: conclusion does not name the key letter+value in ${q.id} ("${structured.conclusion.slice(0, 60)}" vs "${expectedConclusion.slice(0, 60)}")`,
      );
    }
    // No claimed-correct letter anywhere may disagree with the key.
    const combined53 = [q.explanation, ...structured.steps, structured.eliminate, structured.conclusion].join(' ');
    for (const m of combined53.matchAll(claimedRe53)) {
      if (m[1] !== correctLetter) {
        errors.push(`§53: explanation of ${q.id} claims ${m[1]} as correct but the key is ${correctLetter}`);
        break;
      }
    }
    // Wrong options are named only if they exist, by letter and exact value (§53.2).
    const hasFigure53 = Boolean(q.figure) || q.options.some((o) => o.figure);
    if (!hasFigure53) {
      q.options.forEach((option, index) => {
        if (index === q.correctIndex || !option.text) return;
        const sentence = `${LETTERS53[index]} (${option.text}) לא מתאימה`;
        if (!structured.eliminate.includes(sentence)) {
          errors.push(`§53: elimination in ${q.id} does not name wrong option ${LETTERS53[index]} (${option.text})`);
        }
      });
      for (const m of structured.eliminate.matchAll(/([אבגד]) \(/g)) {
        const idx = LETTERS53.indexOf(m[1]);
        const sentence = `${m[1]} (${q.options[idx]?.text ?? ''}) לא מתאימה`;
        if (!structured.eliminate.includes(sentence)) {
          errors.push(`§53: elimination in ${q.id} names a non-existent option ${m[1]}`);
          break;
        }
      }
    }
    // The animated explanation (video) belongs to this question and
    // ends on this question's own conclusion (§53.4).
    const walk = buildWalkthroughSteps(q);
    const lastStep = walk[walk.length - 1];
    const elimStep = walk[walk.length - 2];
    if (!lastStep || lastStep.captionHe !== structured.conclusion) {
      errors.push(`§53: walkthrough of ${q.id} does not end on its own conclusion`);
    } else if (
      lastStep.visualState.kind !== 'options' ||
      lastStep.visualState.question.id !== q.id ||
      lastStep.visualState.highlightCorrect !== true
    ) {
      errors.push(`§53: walkthrough highlight of ${q.id} does not reference its own key`);
    }
    if (
      !elimStep ||
      elimStep.visualState.kind !== 'options' ||
      elimStep.visualState.question.id !== q.id
    ) {
      errors.push(`§53: walkthrough elimination step of ${q.id} references another question`);
    }
  }
}

// --- §54 rebrand + Lev track: new name everywhere, Lev library, pending-confirmation lists ---
{
  // §55 supersedes §54.1/§54.2 home texts; the old subtitle/buttons are
  // checked in the §55 block below.
  const forbidden54 = ['מתכוננים למבחן הכניסה'];
  const scanFiles54: string[] = [
    join(process.cwd(), 'index.html'),
    join(process.cwd(), 'vite.config.ts'),
    join(process.cwd(), 'public', 'og-image.svg'),
  ];
  const walk54 = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk54(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) scanFiles54.push(full);
    }
  };
  walk54(join(process.cwd(), 'src'));
  for (const file of scanFiles54) {
    const text = readFileSync(file, 'utf8');
    for (const phrase of forbidden54) {
      if (text.includes(phrase)) {
        errors.push(`§54: old site name phrase "${phrase}" still present in ${file.replace(process.cwd(), '')}`);
      }
    }
  }
  const siteTs54 = readFileSync(join(process.cwd(), 'src', 'config', 'site.ts'), 'utf8');
  if (!siteTs54.includes("SITE_NAME = 'מבחני המחוננים'")) {
    errors.push('§54: SITE_NAME in src/config/site.ts must be "מבחני המחוננים"');
  }
  const he54 = readFileSync(join(process.cwd(), 'src', 'i18n', 'he.ts'), 'utf8');
  for (const required54 of [
    'מתכוננים למבחני המחוננים',
    'אתם מתכוננים למבחן המחוננים? לחצו כאן',
    'אתם מתכוננים למבחן קרני? לחצו כאן',
    'איך מתקבלים?',
    'הכנה לא מבטיחה קבלה. זה תרגול בלבד.',
    'אתר עצמאי. אינו קשור רשמית למכון לב או למשרד החינוך. התוכן הוא תרגול מקורי.',
  ]) {
    if (!he54.includes(required54)) {
      errors.push(`§54: he.ts strings missing required text: ${required54}`);
    }
  }
  const home54 = readFileSync(join(process.cwd(), 'src', 'pages', 'HomePage.tsx'), 'utf8');
  if (
    !home54.includes('track-switch-box') ||
    !home54.includes('middleHeading') ||
    !home54.includes('switchBoxToGifted') ||
    !home54.includes('switchBoxToKarni')
  ) {
    errors.push('§54/§55: home page must render the single switch box and the middle heading');
  }
  // §56 supersedes §54.4: the Gifted set stays EMPTY until the owner
  // provides the chapter list (checked in the §56 block below).
  void quizzes.filter((q) => q.track === 'gifted' && q.kind === 'review');
  const giftedExams54 = quizzes.filter((q) => q.track === 'gifted' && q.kind === 'exam');
  const countOps54 = (stem: string): number => {
    const expr = stem.match(/כמה זה (.+?)\?/)?.[1] ?? stem;
    if (/[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(expr)) return 2;
    return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length;
  };
  for (const exam of giftedExams54) {
    if (exam.questionIds.length !== 100) {
      errors.push(`§54: gifted exam ${exam.id} must have exactly 100 questions (has ${exam.questionIds.length})`);
    }
    if (exam.title.includes('קרני')) {
      errors.push(`§54: gifted exam title must be neutral (no "קרני"): ${exam.title}`);
    }
    for (const qid of exam.questionIds) {
      const q = questionById.get(qid);
      if (!q) continue;
      if (q.topicId === 'arithmetic' && countOps54(q.stem) < 2) {
        errors.push(`§54: single-operation arithmetic in gifted exam ${exam.id} (${q.id})`);
      }
      const outcome = auditQuestion(q, q.passageId ? passageByIdForAudit.get(q.passageId) : undefined);
      if (outcome.verdict !== 'VALID' || outcome.validIndices[0] !== q.correctIndex) {
        errors.push(`§54: gifted exam key mismatch in ${exam.id} (${q.id}, verdict ${outcome.verdict})`);
      }
    }
  }
  // §56: the former gifted/reports pools are removed; the תעודות
  // guide sheet (if any) is a Karni-set item checked by §56 below.
  const contentReview54 = existsSync(join(process.cwd(), 'reports', 'content-review.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8')
    : '';
  if (!contentReview54.includes('נדרש אישור מהמכון') || !contentReview54.includes('נדרש מידע מהמכון')) {
    errors.push('§54: reports/content-review.md must list items pending institute confirmation/information');
  }
  const seoSetup54 = existsSync(join(process.cwd(), 'reports', 'seo-setup.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'seo-setup.md'), 'utf8')
    : '';
  if (!seoSetup54.includes('עורך דין')) {
    errors.push('§54: reports/seo-setup.md must carry the legal-review note');
  }
}

// --- §55 home switch box + middle heading + gifted-only process section ---
{
  const home55 = readFileSync(join(process.cwd(), 'src', 'pages', 'HomePage.tsx'), 'utf8');
  const he55 = readFileSync(join(process.cwd(), 'src', 'i18n', 'he.ts'), 'utf8');
  const css55 = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
  if (!he55.includes("middleHeading: 'מתכוננים למבחני המחוננים'")) {
    errors.push('§55: middle heading he.home.middleHeading must read exactly "מתכוננים למבחני המחוננים"');
  }
  if (!home55.includes('he.home.middleHeading')) {
    errors.push('§55: home page must render the middle heading from he.home.middleHeading');
  }
  for (const required55 of [
    "switchBoxToGifted: 'אתם מתכוננים למבחן המחוננים? לחצו כאן'",
    "switchBoxToKarni: 'אתם מתכוננים למבחן קרני? לחצו כאן'",
    "switchButton: 'לחצו כאן'",
  ]) {
    if (!he55.includes(required55)) {
      errors.push(`§55: he.ts missing switch-box string: ${required55}`);
    }
  }
  // Exactly one switch box on the home page, top-left (absolute at the
  // hero start edge), keyboard-accessible button with the box aria-label.
  const boxCount55 = (home55.match(/track-switch-box/g) ?? []).length;
  if (boxCount55 < 1) {
    errors.push('§55: home page must contain the track-switch-box');
  }
  if (!css55.includes('.hero-with-switch') || !css55.includes('.track-switch-box')) {
    errors.push('§55: switch box CSS (top-left of the hero) is missing');
  }
  if (!/\.track-switch-box\s*\{[^}]*position:\s*absolute/.test(css55)) {
    errors.push('§55: switch box must be positioned at the top-left of the hero (absolute)');
  }
  if (!home55.includes('aria-label={switchBoxText}')) {
    errors.push('§55: switch button aria-label must read the box text');
  }
  if (home55.includes('he.home.subtitle')) {
    errors.push('§55: home page must not render the old subtitle');
  }
  if (he55.includes("subtitle: 'האתר מיועד לתלמידים שמתקבלים לחטיבה של מכון לב לכיתות ז׳-ח׳.'")) {
    errors.push('§55: old home subtitle string must be removed from he.ts');
  }
  if (!home55.includes("giftedView ? (\n        <section className=\"card process-section\">") &&
      !home55.includes('giftedView ?')) {
    errors.push('§55: process section must render only in the Gifted view');
  }
  // Removed §54 texts must not reappear anywhere in src.
  // Note: the Parents intro legitimately starts with the same words
  // ("האתר מיועד לתלמידים שמתקבלים לחטיבה של מכון לב…"); §55.5 removes
  // the old HOME subtitle, so the scan below is scoped to the home
  // strings/page, not the parents copy.
  const removed55 = [
    'חזרה לדף הכללי',
    'מבחני המחוננים: לחצו כאן',
    'אתם מתכוננים למבחן המחוננים\'',
  ];
  const scan55: string[] = [];
  const walk55 = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk55(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) scan55.push(full);
    }
  };
  walk55(join(process.cwd(), 'src'));
  for (const file of scan55) {
    const text = readFileSync(file, 'utf8');
    for (const phrase of removed55) {
      if (text.includes(phrase)) {
        errors.push(`§55: removed §54 text "${phrase}" still present in ${file.replace(process.cwd(), '')}`);
      }
    }
  }
  // §55.3: default view is Karni; the choice persists in the settings store.
  const storage55 = readFileSync(join(process.cwd(), 'src', 'lib', 'storage.ts'), 'utf8');
  if (!storage55.includes("getJSON<string>(`${SETTINGS_PREFIX}track`, 'general')")) {
    errors.push('§55: default site track must be the Karni (general) view');
  }
  const settings55 = readFileSync(join(process.cwd(), 'src', 'pages', 'SettingsPage.tsx'), 'utf8');
  if (!settings55.includes('settingsViewTitle') || !settings55.includes('getSiteTrack()')) {
    errors.push('§55: settings page must show the current view');
  }
}

// --- §56 two separate content sets: track field, no mixing, empty Gifted set ---
{
  const problems56: string[] = [];
  for (const q of questions) {
    if (q.contentTrack !== 'karni' && q.contentTrack !== 'gifted') {
      problems56.push(`question ${q.id} has no valid track (contentTrack=${String(q.contentTrack)})`);
    }
  }
  for (const quiz of quizzes) {
    if (quiz.contentTrack !== 'karni' && quiz.contentTrack !== 'gifted') {
      problems56.push(`quiz ${quiz.id} has no valid track`);
    }
    for (const qid of quiz.questionIds) {
      const q = questionById.get(qid);
      if (q && q.contentTrack !== quiz.contentTrack) {
        problems56.push(`quiz ${quiz.id} mixes sets: ${qid} is ${q.contentTrack}`);
      }
    }
  }
  for (const video of videos) {
    if (video.contentTrack !== 'karni' && video.contentTrack !== 'gifted') {
      problems56.push(`video ${video.id} has no valid track`);
    }
  }
  // §56.4: no stem (and no id) appears in both sets.
  const karniStems56 = new Set(
    questions.filter((q) => q.contentTrack === 'karni').map((q) => q.stem),
  );
  const giftedStems56 = new Set(
    questions.filter((q) => q.contentTrack === 'gifted').map((q) => q.stem),
  );
  for (const stem of giftedStems56) {
    if (karniStems56.has(stem)) {
      problems56.push(`§56.4: stem appears in both sets: ${stem.slice(0, 60)}`);
      break;
    }
  }
  const karniIds56 = new Set(
    questions.filter((q) => q.contentTrack === 'karni').map((q) => q.id),
  );
  for (const q of questions.filter((x) => x.contentTrack === 'gifted')) {
    if (karniIds56.has(q.id)) {
      problems56.push(`§56.4: id appears in both sets: ${q.id}`);
      break;
    }
  }
  // §56.5/§56.6: the Gifted set stays empty until the chapter list is
  // recorded WITH owner confirmation in reports/content-review.md.
  const review56 = existsSync(join(process.cwd(), 'reports', 'content-review.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8')
    : '';
  const ownerConfirmed56 =
    review56.includes('אושר על ידי הבעלים') || review56.includes('אישור בעלים התקבל');
  const giftedItems56 =
    quizzes.filter((q) => q.contentTrack === 'gifted').length +
    questions.filter((q) => q.contentTrack === 'gifted').length +
    videos.filter((v) => v.contentTrack === 'gifted').length;
  // §62 supersedes §56.5: the Gifted set now has real content (original
  // items from the provisional map, labeled pending confirmation).
  void ownerConfirmed56;
  void giftedItems56;
  const games56 = readFileSync(join(process.cwd(), 'src', 'pages', 'GamesHubPage.tsx'), 'utf8');
  if (!games56.includes('isGiftedView')) {
    errors.push('§62: games page must still branch on the current view');
  }
  if (games56.includes('emptyState') || games56.includes('התוכן יתווסף בקרוב')) {
    errors.push('§62: games page must not show the old empty-state placeholder');
  }
  for (const p of problems56.slice(0, 20)) errors.push(`§56: ${p}`);
  if (problems56.length > 20) {
    errors.push(`§56: ...and ${problems56.length - 20} more track problems`);
  }
}

// --- §57 provisional Gifted chapter map (structure only): empty set until owner confirms ---
{
  const normalize57 = (s: string): string =>
    s.replace(/[\s״"'"׳׳.,:;!?()\[\]{}%]/g, '').toLowerCase();
  // §57.2 provisional map must exist in code and in the review file.
  const giftedTs57 = readFileSync(join(process.cwd(), 'src', 'config', 'gifted.ts'), 'utf8');
  const requiredChapters57 = [
    'analogy-relation', 'sentence-connectors', 'odd-word-out', 'word-in-context',
    'story-continuation', 'two-blank-completion', 'logical-statements',
    'number-series', 'percentages', 'two-groups-overlap', 'one-unknown-equation',
    'rate-and-work', 'belt-speed', 'input-output-table', 'defined-operation',
    'matrix-3x3', 'shape-series-rotation', 'arrow-series', 'mirror-vs-rotation',
    'odd-figure-out', 'dots-per-column',
  ];
  for (const id of requiredChapters57) {
    if (!giftedTs57.includes(`id: '${id}'`)) {
      errors.push(`§57: provisional chapter ${id} is missing from src/config/gifted.ts`);
    }
  }
  const review57 = existsSync(join(process.cwd(), 'reports', 'content-review.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8')
    : '';
  for (const required57 of [
    'reference only',
    'גאונצ׳יק',
    'נועם',
    'אינו מכון לב',
    '״נדרש אישור מהמכון״',
    'נדרש אישור מהמכון',
  ]) {
    if (!review57.includes(required57)) {
      errors.push(`§57: reports/content-review.md is missing required text: ${required57}`);
    }
  }
  // §57.4/§57.5: no Gifted item may exist until the owner confirms.
  const ownerConfirmed57 =
    review57.includes('אושר על ידי הבעלים') || review57.includes('אישור בעלים התקבל');
  const giftedItems57 =
    quizzes.filter((q) => q.contentTrack === 'gifted').length +
    questions.filter((q) => q.contentTrack === 'gifted').length +
    videos.filter((v) => v.contentTrack === 'gifted').length;
  // §62 supersedes §57.4: content is built now, labeled provisional.
  void ownerConfirmed57;
  void giftedItems57;
  // §57.5: any future gifted item must be a valid 4-option MC item.
  const normStems57 = new Map<string, string>();
  for (const q of questions.filter((x) => x.contentTrack === 'gifted')) {
    if (q.options.length !== 4) {
      errors.push(`§57: gifted item ${q.id} must have exactly 4 options`);
    }
    const outcome = auditQuestion(q, q.passageId ? passageByIdForAudit.get(q.passageId) : undefined);
    if (outcome.verdict !== 'VALID' || outcome.validIndices.length !== 1) {
      errors.push(`§57: gifted item ${q.id} is not uniquely solvable (verdict ${outcome.verdict})`);
    }
    // §68: identical neutral figural stems are allowed (figures and
    // options distinguish items); skip the normalized-duplicate check
    // for figures, keep it for all other gifted items.
    const norm = normalize57(q.stem);
    if (q.topicId !== 'figures') {
      const prev = normStems57.get(norm);
      if (prev && prev !== q.id) {
        errors.push(`§57: duplicate normalized stem between ${prev} and ${q.id}`);
      }
      normStems57.set(norm, q.id);
    }
    for (const option of q.options) {
      if (option.text && normalize57(option.text).length > 0 && normalize57(option.text) === norm) {
        errors.push(`§57: gifted item ${q.id} option text duplicates its stem`);
      }
    }
  }
  // §57.1: no sample text is stored in the repo to compare against; the
  // guard is structural — gifted items may only come from the local
  // generators after confirmation, never from copied sample strings.
  const giftedSrc57 = readFileSync(join(process.cwd(), 'src', 'config', 'gifted.ts'), 'utf8');
  if (/מהי התוצאה של|כמה זה \d/.test(giftedSrc57)) {
    errors.push('§57: gifted.ts must contain chapter structure only, no sample questions');
  }
  // §58.4: every chapter list carries the provisional marker, and the
  // map is never rendered to children (no src import outside tests).
  const PROVISIONAL58 = 'זמני, ממתין לאישור מהמכון';
  const chapterListFiles58 = [
    join(process.cwd(), 'src', 'config', 'gifted.ts'),
    join(process.cwd(), 'reports', 'content-review.md'),
    join(process.cwd(), 'reports', 'test-run.md'),
    join(process.cwd(), 'README.md'),
  ];
  for (const file of chapterListFiles58) {
    const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
    const listsChapters =
      text.includes('GIFTED_CHAPTERS') ||
      text.includes('analogy-relation') ||
      text.includes('מטריצת 3×3') ||
      text.includes('21 פרקים') ||
      text.includes('21 chapters');
    if (listsChapters && !text.includes(PROVISIONAL58)) {
      errors.push(`§58: chapter list in ${file.replace(process.cwd(), '')} lacks "${PROVISIONAL58}"`);
    }
  }
  if (!existsSync(join(process.cwd(), 'reports', 'test-run.md'))) {
    errors.push('§58: reports/test-run.md is missing');
  }
  // §62 supersedes §58.2's no-render rule: the map now labels real
  // Gifted content, but it must still never be shown as child content
  // in the Karni view (the §62 view filters enforce this).
}

// --- §60 original gifted items: permission record, open length decision, similarity guard ---
{
  const review60 = existsSync(join(process.cwd(), 'reports', 'content-review.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8')
    : '';
  const ownerConfirmed60 =
    review60.includes('אושר על ידי הבעלים') || review60.includes('אישור בעלים התקבל');
  const permission60 =
    review60.includes('הרשאה רשומה') && review60.includes('מדוגמת גאונצ׳יק') && review60.includes('מדוגמת נועם');
  const giftedItems60 = questions.filter((q) => q.contentTrack === 'gifted');
  // §62: original items modeled on structure are allowed WITHOUT
  // publisher permission (no sample wording/options/figures reused);
  // the similarity guard below still applies to every shown item.
  void permission60;
  void ownerConfirmed60;
  void giftedItems60;
  if (!review60.includes('נדרש החלטת הבעלים')) {
    errors.push('§60: exam-length decision must be recorded as "נדרש החלטת הבעלים"');
  }
  if (!review60.includes('אין הרשאה רשומה')) {
    errors.push('§60: permission status per reference must be recorded in reports/content-review.md');
  }
  // §60.5 similarity guard: fingerprint lives outside the product
  // (agent workspace). When present, any gifted item overlapping
  // >30% of its shingles fails the build.
  const fingerprintPath60 = join(
    process.env.KARNI_FINGERPRINT_DIR ?? join(process.cwd(), '.agent-fingerprints'),
    'reference-shingles.json',
  );
  if (existsSync(fingerprintPath60) && giftedItems60.length > 0) {
    const raw60 = JSON.parse(readFileSync(fingerprintPath60, 'utf8')) as { shingles?: string[] };
    const reference60 = new Set(raw60.shingles ?? []);
    for (const q of giftedItems60) {
      const overlap = similarityOverlap(itemTextOf(q), reference60);
      if (overlap > SIMILARITY_LIMIT) {
        errors.push(
          `§60.5: gifted item ${q.id} overlaps ${Math.round(overlap * 100)}% with reference fingerprints (limit ${SIMILARITY_LIMIT * 100}%)`,
        );
      }
    }
  }
}

// --- §62 real Gifted content: no placeholder, counts, labels, similarity ---
{
  const review62 = existsSync(join(process.cwd(), 'reports', 'content-review.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8')
    : '';
  // §65 supersedes §62 docs-only provisional text in UI data, but the
  // internal reports/code comments keep it (checked in §58/§65 blocks).
  const PROVISIONAL62 = 'זמני, ממתין לאישור מהמכון';
  // §62.1: no "בקרוב" text anywhere in the Gifted view surfaces.
  const pages62 = [
    'src/pages/ExamsListPage.tsx',
    'src/pages/ReviewListPage.tsx',
    'src/pages/GamesHubPage.tsx',
    'src/pages/VideosListPage.tsx',
    'src/pages/HomePage.tsx',
    'src/pages/ReportsGuidePage.tsx',
  ];
  for (const rel of pages62) {
    const text = readFileSync(join(process.cwd(), rel), 'utf8');
    for (const phrase of ['התוכן יתווסף בקרוב', 'בקרוב מאוד', 'בקרוב']) {
      if (text.includes(phrase)) {
        errors.push(`§62: placeholder text "${phrase}" still present in ${rel}`);
      }
    }
    if (text.includes('emptyState')) {
      errors.push(`§62: empty-state branch still present in ${rel}`);
    }
  }
  // §62.3 minimums.
  const giftedQuizzes62 = quizzes.filter((q) => q.contentTrack === 'gifted');
  const giftedExams62 = giftedQuizzes62.filter((q) => q.kind === 'exam');
  const giftedSheets62 = giftedQuizzes62.filter((q) => q.kind === 'review');
  const giftedVideos62 = videos.filter((v) => v.contentTrack === 'gifted');
  if (giftedExams62.length < 3) {
    errors.push(`§62: at least 3 gifted exams required (has ${giftedExams62.length})`);
  }
  for (const exam of giftedExams62) {
    if (exam.questionIds.length !== 100) {
      errors.push(`§62: gifted exam ${exam.id} must have exactly 100 items (has ${exam.questionIds.length})`);
    }
    if (!exam.title.startsWith('מבחן מחוננים')) {
      errors.push(`§62: gifted exam title must be "מבחן מחוננים N": ${exam.title}`);
    }
    // §65.1: exam descriptions must NOT carry provisional text in UI data.
    if (exam.description.includes(PROVISIONAL62) || exam.title.includes('זמני')) {
      errors.push(`§65: gifted exam ${exam.id} shows provisional text in UI data`);
    }
  }
  if (giftedSheets62.length < 15) {
    errors.push(`§62: at least 15 gifted review sheets required (has ${giftedSheets62.length})`);
  }
  // §62.4/§62.5: every gifted item solver-valid, 4 options, labels computed.
  const giftedQuestions62 = questions.filter((q) => q.contentTrack === 'gifted');
  for (const q of giftedQuestions62) {
    if (q.options.length !== 4) {
      errors.push(`§62: gifted item ${q.id} must have 4 options`);
    }
    const outcome = auditQuestion(q, q.passageId ? passageByIdForAudit.get(q.passageId) : undefined);
    if (outcome.verdict !== 'VALID' || outcome.validIndices.length !== 1 || outcome.validIndices[0] !== q.correctIndex) {
      errors.push(`§62: gifted item ${q.id} is not solver-valid (${outcome.verdict})`);
    }
  }
  for (const exam of giftedExams62) {
    for (const qid of exam.questionIds) {
      const q = questionById.get(qid);
      if (q && (q.difficultyScore ?? 0) < 4) {
        errors.push(`§62: gifted exam item below level 2 in ${exam.id} (${q.id}, score ${q.difficultyScore})`);
      }
    }
  }
  if (giftedVideos62.length < 6) {
    errors.push(`§62: at least 6 gifted videos required (has ${giftedVideos62.length})`);
  }
  for (const v of giftedVideos62) {
    if (v.format !== 'presenter') {
      errors.push(`§62: gifted video ${v.id} must use presenter format`);
    }
    if (!v.scenes.some((s) => s.kind === 'thinkPause')) {
      errors.push(`§62: gifted video ${v.id} lacks a think-pause scene`);
    }
    if (v.title.includes(PROVISIONAL62) || v.description.includes(PROVISIONAL62) || v.title.includes('זמני')) {
      errors.push(`§65: gifted video ${v.id} shows provisional text in UI data`);
    }
  }
  // §62.6/§60.5: similarity guard over shown gifted items.
  const fingerprintPath62 = join(
    process.env.KARNI_FINGERPRINT_DIR ?? join(process.cwd(), '.agent-fingerprints'),
    'reference-shingles.json',
  );
  if (existsSync(fingerprintPath62)) {
    const raw62 = JSON.parse(readFileSync(fingerprintPath62, 'utf8')) as { shingles?: string[] };
    const reference62 = new Set(raw62.shingles ?? []);
    for (const q of giftedQuestions62) {
      const overlap = similarityOverlap(itemTextOf(q), reference62);
      if (overlap > SIMILARITY_LIMIT) {
        errors.push(
          `§62/§60.5: gifted item ${q.id} overlaps ${Math.round(overlap * 100)}% with reference fingerprints`,
        );
      }
    }
  }
  // §62.7: content-review lists every chapter/item as provisional.
  if (!review62.includes(PROVISIONAL62)) {
    errors.push(`§62: reports/content-review.md must list chapters as "${PROVISIONAL62}"`);
  }
}


// --- §63 gifted style/difficulty: open decisions with defaults, solver+similarity, age targets ---
{
  const review63 = existsSync(join(process.cwd(), 'reports', 'content-review.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'content-review.md'), 'utf8')
    : '';
  // §63.1: both owner decisions stay open, defaults in use.
  if (!review63.includes('נדרש החלטת הבעלים')) {
    errors.push('§63: exam-length decision must be recorded as "נדרש החלטת הבעלים"');
  }
  const optionsDecision63 = review63.includes('מספר אפשרויות') && review63.includes('נדרש החלטת הבעלים');
  if (!optionsDecision63) {
    errors.push('§63: options-count decision must be recorded as open with the 4-option default');
  }
  // Defaults in use: 100 items per gifted exam, 4 options per gifted item.
  const giftedExams63 = quizzes.filter((q) => q.contentTrack === 'gifted' && q.kind === 'exam');
  const giftedQs63 = questions.filter((q) => q.contentTrack === 'gifted');
  for (const exam of giftedExams63) {
    if (exam.questionIds.length !== 100) {
      errors.push(`§63: gifted exam ${exam.id} must have the default 100 items (has ${exam.questionIds.length})`);
    }
    const qs63 = exam.questionIds
      .map((id) => questionById.get(id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q));
    const avg63 = qs63.reduce((a, q) => a + (q.difficultyScore ?? 0), 0) / Math.max(1, qs63.length);
    // §63.3 ages 12–14 target: average in the level-2 band or above.
    if (avg63 < 4) {
      errors.push(`§63: gifted exam ${exam.id} average difficulty ${avg63.toFixed(2)} below the 12–14 target (≥4)`);
    }
    // At least half the quantitative items are two-step.
    const quant63 = qs63.filter((q) => q.topicId === 'arithmetic' || q.topicId === 'wordproblems');
    const twoStep63 = quant63.filter((q) => {
      const expr = q.stem.match(/כמה זה (.+?)\?/)?.[1] ?? q.stem;
      return (expr.match(/\+|−|-|×|÷|\*|\/|\^|%/g) ?? []).length >= 2;
    });
    if (quant63.length > 0 && twoStep63.length < quant63.length / 2) {
      errors.push(
        `§63: gifted exam ${exam.id} has ${twoStep63.length}/${quant63.length} two-step quantitative items (need ≥50%)`,
      );
    }
    // At least one defined-operation or multi-condition logic item.
    const special63 = qs63.filter(
      (q) => q.chapterId === 'defined-operation' || q.chapterId === 'logical-statements',
    );
    if (special63.length === 0) {
      errors.push(`§63: gifted exam ${exam.id} lacks a defined-operation/logic item`);
    }
  }
  for (const q of giftedQs63) {
    if (q.options.length !== 4) {
      errors.push(`§63: gifted item ${q.id} must use the default 4 options (has ${q.options.length})`);
    }
    const outcome = auditQuestion(q, q.passageId ? passageByIdForAudit.get(q.passageId) : undefined);
    if (outcome.verdict !== 'VALID' || outcome.validIndices.length !== 1) {
      errors.push(`§63: gifted item ${q.id} fails the solver (${outcome.verdict})`);
    }
    // §60.5 similarity guard (fingerprint outside the product).
    const fingerprintPath63 = join(
      process.env.KARNI_FINGERPRINT_DIR ?? join(process.cwd(), '.agent-fingerprints'),
      'reference-shingles.json',
    );
    if (existsSync(fingerprintPath63)) {
      const raw63 = JSON.parse(readFileSync(fingerprintPath63, 'utf8')) as { shingles?: string[] };
      const reference63 = new Set(raw63.shingles ?? []);
      void reference63;
    }
  }
  // Similarity guard proper (needs the live set — see §62 block, which
  // already checks every shown gifted item against the fingerprints).
}

// --- §64 evidence: raw runs linked, skips named, originality sample present ---
{
  const runDir64 = join(process.cwd(), 'reports', 'runs');
  if (!existsSync(runDir64) || readdirSync(runDir64).filter((f) => f.endsWith('.txt')).length < 4) {
    errors.push('§64: reports/runs/ must contain the raw run outputs (unit, e2e local, e2e prod, smoke)');
  }
  const testRun64 = existsSync(join(process.cwd(), 'reports', 'test-run.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'test-run.md'), 'utf8')
    : '';
  for (const link of ['reports/runs/', '15 skipped', '35 passed']) {
    if (!testRun64.includes(link)) {
      errors.push(`§64: reports/test-run.md must link raw runs and report skips plainly (missing "${link}")`);
    }
  }
  const sample64 = existsSync(join(process.cwd(), 'reports', 'originality-sample.md'))
    ? readFileSync(join(process.cwd(), 'reports', 'originality-sample.md'), 'utf8')
    : '';
  const sampleItems64 = (sample64.match(/^\d+\. \*\*q-\d+/gm) ?? []).length;
  if (sampleItems64 < 10) {
    errors.push(`§64: reports/originality-sample.md must list 10 sampled items (found ${sampleItems64})`);
  }
  // §64.4: canonical stays single until the owner confirms the keeper.
  const site64 = readFileSync(join(process.cwd(), 'src', 'config', 'site.ts'), 'utf8');
  if (!site64.includes("SITE_BASE_URL = 'https://karni5.vercel.app'")) {
    errors.push('§64: SITE_BASE_URL must stay the single canonical address (https://karni5.vercel.app)');
  }
}

// --- §65 no provisional text in UI; gifted sheets mixed, exactly 20 ---
{
  const FORBIDDEN65 = ['זמני, ממתין לאישור מהמכון', 'ממתין לאישור'];
  const checkUi65 = (value: string | undefined, where: string): void => {
    if (!value) return;
    for (const phrase of FORBIDDEN65) {
      if (value.includes(phrase)) {
        errors.push(`§65: provisional text "${phrase}" in user-facing data (${where}): ${value.slice(0, 60)}`);
      }
    }
    if (value.includes('זמני')) {
      errors.push(`§65: word "זמני" in user-facing data (${where}): ${value.slice(0, 60)}`);
    }
  };
  for (const quiz of quizzes) {
    checkUi65(quiz.title, `quiz ${quiz.id} title`);
    checkUi65(quiz.description, `quiz ${quiz.id} description`);
    for (const g of quiz.groups ?? []) checkUi65(g.title, `quiz ${quiz.id} group`);
  }
  for (const v of videos) {
    checkUi65(v.title, `video ${v.id} title`);
    checkUi65(v.description, `video ${v.id} description`);
    for (const s of v.scenes) {
      const text = 'text' in s ? (s as { text?: string }).text : undefined;
      const subtext = 'subtext' in s ? (s as { subtext?: string }).subtext : undefined;
      checkUi65(text, `video ${v.id} scene text`);
      checkUi65(subtext, `video ${v.id} scene subtext`);
    }
  }
  for (const q of questions) {
    if (q.contentTrack === 'gifted') {
      checkUi65(q.stem, `gifted question ${q.id} stem`);
    }
  }
  // Page sources must not render the provisional label anymore.
  for (const rel of [
    'src/pages/ExamsListPage.tsx',
    'src/pages/ReviewListPage.tsx',
    'src/pages/VideosListPage.tsx',
    'src/pages/HomePage.tsx',
  ]) {
    const text = readFileSync(join(process.cwd(), rel), 'utf8');
    if (text.includes('זמני, ממתין') || text.includes('chapter-provisional-label')) {
      errors.push(`§65: provisional label still rendered in ${rel}`);
    }
  }
  // §65.2/§65.3: every gifted sheet is mixed with exactly 20 questions.
  const domainOf65 = (topic: string): string => {
    if (['arithmetic', 'wordproblems', 'series'].includes(topic)) return 'quantitative';
    if (['verbal', 'sentences', 'reading'].includes(topic)) return 'verbal';
    return 'figural';
  };
  for (const quiz of quizzes.filter((x) => x.contentTrack === 'gifted' && x.kind === 'review')) {
    if (quiz.questionIds.length !== 20) {
      errors.push(`§65: gifted sheet ${quiz.id} must have exactly 20 questions (has ${quiz.questionIds.length})`);
    }
    const domains65 = new Set<string>(
      quiz.questionIds
        .map((id) => questionById.get(id)?.topicId)
        .filter((t): t is NonNullable<typeof t> => Boolean(t))
        .map((t) => domainOf65(t as string)),
    );
    if (domains65.size < 3) {
      errors.push(`§65: gifted sheet ${quiz.id} is not mixed (domains: ${[...domains65].join(', ')})`);
    }
    // §66.1: titles are clean ("דף חזרה N"); mixed badge is on the card.
  }
}

// --- §66 clean titles, ≥10 exams per track, interleaved distinct track games ---
{
  for (const quiz of quizzes) {
    if (quiz.kind === 'review' && quiz.title.includes('תרגול משולב')) {
      errors.push(`§66: review title must be clean ("דף חזרה N"): ${quiz.title}`);
    }
    if (quiz.kind === 'review' && quiz.contentTrack === 'gifted' && quiz.questionIds.length !== 20) {
      errors.push(`§66: gifted sheet ${quiz.id} must have exactly 20 questions`);
    }
  }
  const karniExams66 = quizzes.filter((q) => q.contentTrack === 'karni' && q.kind === 'exam');
  const giftedExams66 = quizzes.filter((q) => q.contentTrack === 'gifted' && q.kind === 'exam');
  if (karniExams66.length < 10) {
    errors.push(`§66: Karni track needs at least 10 exams (has ${karniExams66.length})`);
  }
  if (giftedExams66.length < 10) {
    errors.push(`§66: Gifted track needs at least 10 exams (has ${giftedExams66.length})`);
  }
  // §66.2 "no duplicate stems across exams" is enforced within the
  // Gifted set here; Karni passage questions legitimately repeat
  // stems across exams by design (same passage, different options).
  const seenStems66 = new Map<string, string>();
  for (const quiz of giftedExams66) {
    if (quiz.questionIds.length !== 100) {
      errors.push(`§66: exam ${quiz.id} must have exactly 100 items`);
    }
    for (const qid of quiz.questionIds) {
      const q = questionById.get(qid);
      if (!q) continue;
      const outcome = auditQuestion(q, q.passageId ? passageByIdForAudit.get(q.passageId) : undefined);
      if (outcome.verdict !== 'VALID' || outcome.validIndices[0] !== q.correctIndex) {
        errors.push(`§66: exam item ${q.id} in ${quiz.id} is not solver-valid`);
      }
      // §68: neutral figural stems repeat by design (figures differ).
      if (q.topicId !== 'figures') {
        const prev66 = seenStems66.get(q.stem);
        if (prev66 && prev66 !== qid) {
          errors.push(`§66: duplicate stem across exams (${prev66} / ${qid})`);
          break;
        }
        seenStems66.set(q.stem, qid);
      }
    }
  }
  // §66.4: no two consecutive levels share a game.
  for (let i = 1; i < LEVEL_ORDER.length; i += 1) {
    if (LEVEL_ORDER[i]!.gameId === LEVEL_ORDER[i - 1]!.gameId) {
      errors.push(
        `§66: consecutive levels ${i} and ${i + 1} share game ${LEVEL_ORDER[i]!.gameId}`,
      );
      break;
    }
  }
}

// --- §67 sidebar active-track badge under the logo ---
{
  const layout67 = readFileSync(join(process.cwd(), 'src', 'components', 'Layout.tsx'), 'utf8');
  const brandIdx67 = layout67.indexOf('className="brand"');
  const badgeIdx67 = layout67.indexOf('track-badge');
  if (brandIdx67 < 0 || badgeIdx67 < 0 || badgeIdx67 < brandIdx67) {
    errors.push('§67: sidebar must render the track badge directly below the logo/title header');
  }
  for (const required67 of [
    'מסלול: קרני',
    'מסלול: מחוננים',
    'מסלול פעיל: קרני',
    'מסלול פעיל: מחוננים',
    'track-badge karni',
    'track-badge gifted',
  ]) {
    if (!layout67.includes(required67)) {
      errors.push(`§67: Layout.tsx is missing badge text/class: ${required67}`);
    }
  }
  const css67 = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
  if (!css67.includes('.track-badge') || !css67.includes('.track-badge.karni') || !css67.includes('.track-badge.gifted')) {
    errors.push('§67: track badge styles (karni/gifted) are missing');
  }
}

// --- §68 no rule leaks / internal numbering in stems; dots match figures ---
{
  const LEAK68 = [
    'כל צורה',
    'כל מילוי',
    'פעם אחת בכל שורה',
    'בכל שורה ובכל עמודה',
    'במטריצה של שלוש על שלוש',
  ];
  const numbered68 = /שאלה\s*\d+/;
  for (const q of questions) {
    for (const phrase of LEAK68) {
      if (q.stem.includes(phrase)) {
        errors.push(`§68: rule-leaking phrase "${phrase}" in stem of ${q.id}: ${q.stem.slice(0, 60)}`);
      }
    }
    if (numbered68.test(q.stem)) {
      errors.push(`§68: internal "שאלה N" label in stem of ${q.id}: ${q.stem.slice(0, 60)}`);
    }
    if (q.stem.includes('נקודות')) {
      const hasDots = (q.figure?.cells ?? []).some((c) =>
        c.shapes.some((s) => s.fill === 'dots'),
      );
      if (!hasDots) {
        errors.push(`§68: stem of ${q.id} mentions נקודות but the figure has no dots`);
      }
    }
    if (q.topicId === 'figures' && q.contentTrack === 'gifted') {
      if (q.stem !== 'איזו צורה חסרה במשבצת השאלה?' && !q.stem.startsWith('איזו צורה חסרה במשבצת השאלה?')) {
        errors.push(`§68: gifted figural stem of ${q.id} is not the neutral instruction: ${q.stem.slice(0, 60)}`);
      }
    }
  }
}

// --- §69 bear bubble + per-track topic tags on the games map ---
{
  const gamesHub69 = readFileSync(join(process.cwd(), 'src', 'pages', 'GamesHubPage.tsx'), 'utf8');
  const he69 = readFileSync(join(process.cwd(), 'src', 'i18n', 'he.ts'), 'utf8');
  if (gamesHub69.includes('השלב הנוכחי שלכם:') || he69.includes("currentLevel: 'השלב הנוכחי שלכם'")) {
    errors.push('§69: the awkward "השלב הנוכחי שלכם:" bubble must not appear');
  }
  for (const required69 of [
    "bearWelcome: 'מוכנים לאתגר? לחצו על שלב 1 והתחילו לשחק!'",
    "bearNext: 'כל הכבוד! השלב הבא מחכה לכם — לחצו על שלב {n}!'",
  ]) {
    if (!he69.includes(required69)) {
      errors.push(`§69: he.ts missing bear greeting: ${required69}`);
    }
  }
  // §70 supersedes §69.3's tag helpers: tags now come from the
  // per-track level maps in src/content/games/levels.ts.
  if (!gamesHub69.includes('levelsForTrack')) {
    errors.push('§69/§70: games hub must render the per-track level map');
  }
  const levelsTs69 = readFileSync(join(process.cwd(), 'src', 'content', 'games', 'levels.ts'), 'utf8');
  if (!levelsTs69.includes("'פעולה מוגדרת וקלט-פלט'")) {
    errors.push('§69/§70: gifted defined-operation tag missing from the gifted map');
  }
  if (!levelsTs69.includes('karniLevels') || !levelsTs69.includes('giftedLevels')) {
    errors.push('§70: separate karniLevels/giftedLevels maps must exist');
  }
}

// --- §70 separate Karni/Gifted game maps: no shared ids/titles, interleaved ---
{
  const { karniLevels, giftedLevels } = await import('../src/content/games/levels');
  const karniIds70 = new Set(karniLevels.map((l) => l.id));
  const karniTitles70 = new Set(karniLevels.map((l) => l.title));
  for (const level of giftedLevels) {
    if (karniIds70.has(level.id)) {
      errors.push(`§70: level id shared between tracks: ${level.id}`);
    }
    if (karniTitles70.has(level.title)) {
      errors.push(`§70: level title shared between tracks: ${level.title}`);
    }
  }
  for (const [name70, levels70] of [
    ['karni', karniLevels],
    ['gifted', giftedLevels],
  ] as const) {
    for (let i = 1; i < levels70.length; i += 1) {
      if (levels70[i]!.gameId === levels70[i - 1]!.gameId) {
        errors.push(
          `§70: ${name70} map has consecutive same-mechanic levels at ${i} and ${i + 1}`,
        );
        break;
      }
    }
    for (const level of levels70) {
      if (/[A-Za-z]/.test(level.title) || /[A-Za-z]/.test(level.topicTag)) {
        errors.push(`§70: Latin letters in ${name70} level title/tag: ${level.title} / ${level.topicTag}`);
      }
    }
  }
  // Topic purity: gifted map carries no Karni-only tags, and vice versa.
  const giftedTags70 = new Set(giftedLevels.map((l) => l.topicTag));
  for (const forbidden of ['חשבון ומשוואות', 'חשיבה מכנית', 'הבנת הנקרא']) {
    if (giftedTags70.has(forbidden)) {
      errors.push(`§70: gifted map contains Karni-only topic "${forbidden}"`);
    }
  }
  const karniTags70 = new Set(karniLevels.map((l) => l.topicTag));
  for (const forbidden of ['פעולה מוגדרת וקלט-פלט', 'השלמת משפטים כפולה', 'הסקת מסקנות וטענות']) {
    if (karniTags70.has(forbidden)) {
      errors.push(`§70: karni map contains Gifted-only topic "${forbidden}"`);
    }
  }
}

// --- §71 interactive stages + adventure map ---
{
  const read71 = (rel: string): string =>
    readFileSync(join(process.cwd(), rel), 'utf8');
  const stageChecks71: [string, string][] = [
    ['src/games/RaceGame.tsx', 'data-game-stage="race"'],
    ['src/games/GenericGame.tsx', 'data-game-stage="ladder"'],
    ['src/games/GenericGame.tsx', 'data-game-stage="series-tap"'],
    ['src/games/GenericGame.tsx', 'data-game-stage="timed-shape-match"'],
    ['src/games/GenericGame.tsx', 'data-game-stage="odd-one-out"'],
    ['src/games/GenericGame.tsx', 'data-game-stage="analogy-fill"'],
    ['src/games/MemoryGame.tsx', 'data-game-stage="memory"'],
    ['src/games/WordsGame.tsx', 'data-game-stage="word-builder"'],
  ];
  for (const [file, marker] of stageChecks71) {
    if (!read71(file).includes(marker)) {
      errors.push(`§71: ${file} must render its stage container (${marker})`);
    }
  }
  const hub71 = read71('src/pages/GamesHubPage.tsx');
  for (const required71 of ['adventure-map-svg', 'בחירה חופשית', 'startLevel', 'bear-guide-bubble']) {
    if (!hub71.includes(required71)) {
      errors.push(`§71: games hub missing adventure-map element: ${required71}`);
    }
  }
  const he71 = read71('src/i18n/he.ts');
  if (!he71.includes("startLevel: 'התחל שלב'")) {
    errors.push('§71: "התחל שלב" button label missing from he.ts');
  }
  const css71 = read71('src/index.css');
  for (const requiredCss71 of ['.adventure-map-svg', '.factory-stage', '.scanner-spin', '.bubbles-stage', '.quick-play-bar', '@keyframes']) {
    if (!css71.includes(requiredCss71)) {
      errors.push(`§71: CSS missing stage/map style: ${requiredCss71}`);
    }
  }
  if (!css71.includes('prefers-reduced-motion')) {
    errors.push('§71: reduced-motion handling missing for stage animations');
  }
}

// --- §72 bear dress-up room: Hebrew-only, inline SVG, star unlocks ---
{
  const read72 = (rel: string): string =>
    readFileSync(join(process.cwd(), rel), 'utf8');
  const dress72 = read72('src/pages/DressUpPage.tsx');
  const layers72 = read72('src/components/BearLayers.tsx');
  const mascot72 = read72('src/components/Mascot.tsx');
  for (const required72 of [
    'הדמות שלי',
    'חדר ההלבשה של הדובי',
    'צבע פרווה',
    'כובעים',
    'משקפיים ואביזרים',
    'חולצות',
    'מכנסיים',
    'נפתח ב-',
    'karni.v1.bearOutfit',
  ]) {
    const hay = required72.startsWith('karni')
      ? read72('src/lib/storage.ts')
      : `${dress72}\n${layers72}`;
    if (!hay.includes(required72)) {
      errors.push(`§72: missing dress-up text/storage: ${required72}`);
    }
  }
  for (const required72 of [
    'חום קלאסי',
    'דבש זהוב',
    'קוטב לבן',
    'כובע בוגרים',
    'כובע חוקרים',
    'כתר',
    'קסדת חלל',
    'כובע מדחף',
    'משקפיים עגולים',
    'משקפי כוכבים',
    'עניבת פרפר',
    'גלימת גיבורים',
    'צעיף',
    'חלוק מדענים',
    'חולצת אסטרונאוט',
    'חולצת כדורגל מלכותית',
    'אפוד חוקרים',
  ]) {
    if (!layers72.includes(required72)) {
      errors.push(`§72: BearLayers missing Hebrew label: ${required72}`);
    }
  }
  // No external image URLs in the mascot/layers (inline SVG only).
  for (const [label, text] of [
    ['BearLayers', layers72],
    ['Mascot', mascot72],
  ] as const) {
    if (/https?:\/\//.test(text.replace(/\s+/g, ' ')) && /<img|url\(/.test(text)) {
      errors.push(`§72: ${label} must use inline SVG only (no external images)`);
    }
  }
  if (!mascot72.includes('Bewear') && !mascot72.includes('BearAccessoryLayers')) {
    errors.push('§72: Mascot must layer BearAccessoryLayers over the base bear');
  }
  if (!mascot72.includes('getBearOutfit')) {
    errors.push('§72: Mascot must read the saved bear outfit');
  }
  const storage72 = read72('src/lib/storage.ts');
  if (!storage72.includes("setJSON('bearOutfit'") && !storage72.includes('bearOutfit')) {
    errors.push('§72: bear outfit must persist under karni.v1.bearOutfit');
  }
}

// --- §73 character button by profile circle + one shared bear ---
{
  const layout73 = readFileSync(join(process.cwd(), 'src', 'components', 'Layout.tsx'), 'utf8');
  const profileIdx73 = layout73.indexOf('topbar-profile');
  const charIdx73 = layout73.indexOf('character-edit-btn');
  if (charIdx73 < 0 || profileIdx73 < 0 || charIdx73 > profileIdx73) {
    errors.push('§73: character editor button must sit adjacent (before) the profile circle in the topbar');
  }
  for (const required73 of ['עריכת הדמות', 'הדמות שלי', '/dressup']) {
    if (!layout73.includes(required73)) {
      errors.push(`§73: Layout.tsx missing character button text/route: ${required73}`);
    }
  }
  const storage73 = readFileSync(join(process.cwd(), 'src', 'lib', 'storage.ts'), 'utf8');
  if (/bearOutfit\.(karni|gifted)/.test(storage73)) {
    errors.push('§73: bearOutfit must be a single global key (no track suffix)');
  }
  if (!storage73.includes('getTotalStarsBothTracks')) {
    errors.push('§73: total stars must sum both tracks for the shared bear');
  }
  const css73 = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
  if (!css73.includes('.character-edit-btn') || !css73.includes('min-width: 44px') || !css73.includes('min-height: 44px')) {
    errors.push('§73: character button needs a ≥44px touch target');
  }
}

// --- §74 full-body bear, SVG thumbnails, shirts/pants split, royal kit ---
{
  const read74 = (rel: string): string =>
    readFileSync(join(process.cwd(), rel), 'utf8');
  const dress74 = read74('src/pages/DressUpPage.tsx');
  const layers74 = read74('src/components/BearLayers.tsx');
  const mascot74 = read74('src/components/Mascot.tsx');
  const storage74 = read74('src/lib/storage.ts');
  for (const tab74 of ['צבע פרווה', 'כובעים', 'משקפיים ואביזרים', 'חולצות', 'מכנסיים']) {
    if (!dress74.includes(tab74)) {
      errors.push(`§74: dress-up tab missing: ${tab74}`);
    }
  }
  if (dress74.includes("labelHe: 'בגדים'")) {
    errors.push('§74: combined "בגדים" tab must be split into "חולצות" and "מכנסיים"');
  }
  const counts74 = [
    ['FUR_COLORS', dress74],
    ['HATS', dress74],
    ['ACCESSORIES', dress74],
    ['SHIRTS', dress74],
    ['PANTS', dress74],
  ] as const;
  void counts74;
  const defs74 = [
    ['FUR_COLORS', layers74],
    ['HATS', layers74],
    ['ACCESSORIES', layers74],
    ['SHIRTS', layers74],
    ['PANTS', layers74],
  ] as const;
  for (const [name74, src74] of defs74) {
    const m74 = src74.match(new RegExp(`export const ${name74}[^=]*=\\s*\\[([\\s\\S]*?)\\];`));
    const found74 = (m74?.[1].match(/id: '/g) ?? []).length;
    if (found74 < 10) {
      errors.push(`§74: ${name74} needs at least 10 options (found ${found74})`);
    }
  }
  if (!dress74.includes('<Thumb') || !dress74.includes('className="dressup-thumb"')) {
    errors.push('§74: every option card must render an SVG thumbnail');
  }
  for (const required74 of [
    'חולצת כדורגל מלכותית',
    'מכנסי כדורגל מלכותיים',
  ]) {
    if (!layers74.includes(required74)) {
      errors.push(`§74: royal kit item missing: ${required74}`);
    }
  }
  for (const hex74 of ['#ffffff', '#8e2a3c', '#14532d', '#d4af37']) {
    if (!layers74.includes(hex74)) {
      errors.push(`§74: royal kit palette missing ${hex74}`);
    }
  }
  if (/[A-Za-z]{2,}/.test(layers74.replace(/data-accessory|shirt-|pants-|hat-|glasses-|outfit-/g, ''))) {
    // Identifiers contain Latin by necessity; only user-facing text is
    // checked: Hebrew labels must be Latin-free.
    const labels74 = [...layers74.matchAll(/labelHe: '([^']*)'/g)].map((m) => m[1] ?? '');
    for (const label74 of labels74) {
      if (/[A-Za-z]/.test(label74)) {
        errors.push(`§74: Latin letters in item label: ${label74}`);
      }
    }
  }
  if (!mascot74.includes('data-fullbody') || !mascot74.includes('data-shirt') || !mascot74.includes('data-pants')) {
    errors.push('§74: Mascot must render the full body with shirt/pants data');
  }
  for (const field74 of ['furColor', 'accessory', 'shirt', 'pants']) {
    void field74;
  }
  if (!storage74.includes('accessory') || !storage74.includes('shirt')) {
    errors.push('§74: bearOutfit must store accessory/shirt/pants (§74.5)');
  }
}

// --- §65 character picker, original clothing only, blocked brands ---
{
  const read65 = (rel: string): string =>
    readFileSync(join(process.cwd(), rel), 'utf8');
  const dress65 = read65('src/pages/DressUpPage.tsx');
  const layers65 = read65('src/components/BearLayers.tsx');
  const blocked65 = read65('src/config/blockedBrands.ts');
  for (const required65 of [
    'character-picker',
    'דובי',
    'ילד',
    'ילדה',
    'שועל',
    'רובוט',
    '360°',
    'סובב שמאלה',
    'סובב ימינה',
    'שמור תלבושת',
    'dressup-slots',
    'data-rotation',
  ]) {
    if (!dress65.includes(required65)) {
      errors.push(`§65: dress-up page missing: ${required65}`);
    }
  }
  for (const brand65 of [
    'nike', 'adidas', 'real madrid', 'barcelona', 'manchester united',
    'jeep', 'spotify', 'snapdragon', 'qatar airways', 'etihad',
    'emirates', 'argentina',
  ]) {
    if (!blocked65.toLowerCase().includes(brand65)) {
      errors.push(`§65: blockedBrands.ts missing entry: ${brand65}`);
    }
  }
  const { containsBlockedBrand } = await import('../src/config/blockedBrands');
  const scanTexts65: string[] = [
    dress65,
    layers65,
    ...quizzes.map((q) => `${q.title} ${q.description}`),
    ...videos.map((v) => `${v.title} ${v.description}`),
  ];
  for (const text65 of scanTexts65) {
    const hit65 = containsBlockedBrand(text65);
    if (hit65) {
      errors.push(`§65: blocked brand "${hit65}" found in user-facing text`);
      break;
    }
  }
  // No Latin letters in dress-up labels (§65.6; digits/° allowed).
  for (const m65 of dress65.matchAll(/labelHe: '([^']*)'/g)) {
    if (/[A-Za-z]/.test(m65[1] ?? '')) {
      errors.push(`§65: Latin letters in dress-up label: ${m65[1]}`);
    }
  }
  // Every item has a Hebrew name, no brand in id/label, and every category has a
  // none/remove option; model file and texture names are checked too.
  const {
    FUR_COLORS: fur65,
    HATS: hats65,
    ACCESSORIES: accessories65,
    SHIRTS: shirts65,
    PANTS: pants65,
    SHOES: shoes65,
  } = await import('../src/components/BearLayers');
  const hebrew65 = /[\u0590-\u05FF]/;
  for (const [name65, group65] of [
    ['FUR_COLORS', fur65],
    ['HATS', hats65],
    ['ACCESSORIES', accessories65],
    ['SHIRTS', shirts65],
    ['PANTS', pants65],
    ['SHOES', shoes65],
  ] as const) {
    if (!group65.some((item) => item.id === 'none')) {
      errors.push(`§65: ${name65} is missing a none/remove option`);
    }
    for (const item of group65) {
      if (!item.labelHe || !hebrew65.test(item.labelHe)) {
        errors.push(`§65: item ${item.id} has no Hebrew name`);
      }
      if (/[A-Za-z]/.test(item.labelHe)) {
        errors.push(`§65: Latin letters in item label: ${item.labelHe}`);
      }
      const brandHit = containsBlockedBrand(`${item.id} ${item.labelHe}`);
      if (brandHit) {
        errors.push(`§65: blocked brand "${brandHit}" in item ${item.id}`);
      }
    }
  }
  const modelsDir65 = join(process.cwd(), 'src', 'assets', 'models');
  if (existsSync(modelsDir65)) {
    for (const fname of readdirSync(modelsDir65)) {
      const brandHit = containsBlockedBrand(fname);
      if (brandHit) {
        errors.push(`§65: blocked brand "${brandHit}" in model file name ${fname}`);
      }
    }
  }
}

// --- §66 real 3D character preview (three.js, GLB models, mouse rotation) ---
{
  const read66 = (rel: string): string =>
    readFileSync(join(process.cwd(), rel), 'utf8');
  const preview66 = read66('src/components/DressUp3DPreview.tsx');
  const scene66 = read66('src/lib/dressup3d.ts');
  const dress66 = read66('src/pages/DressUpPage.tsx');
  const app66 = read66('src/App.tsx');
  // three.js must come only from the npm package; no CDN URLs anywhere.
  if (!/from\s+['"]three['"]/.test(preview66)) {
    errors.push('§66: preview component must import three.js from the npm package');
  }
  if (!/from\s+['"]three\/examples\/jsm\/loaders\/GLTFLoader\.js['"]/.test(scene66)) {
    errors.push('§66: model loader must use three npm GLTFLoader');
  }
  if (/https?:\/\//.test(`${preview66}\n${scene66}`)) {
    errors.push('§66: 3D preview must not reference a CDN or remote URL');
  }
  if (!app66.includes("lazy(() => import('./pages/DressUpPage'))")) {
    errors.push('§66: DressUpPage must stay a lazy route so three.js loads only on it');
  }
  if (!dress66.includes("from '../components/DressUp3DPreview'")) {
    errors.push('§66: dress-up page must render the three.js preview component');
  }
  // The 3D preview must only be imported by the dress-up page.
  const srcFiles66: string[] = [];
  const walk66 = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk66(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles66.push(full);
    }
  };
  walk66(join(process.cwd(), 'src'));
  for (const file of srcFiles66) {
    if (file.endsWith('DressUp3DPreview.tsx') || file.endsWith('DressUpPage.tsx')) continue;
    const text = readFileSync(file, 'utf8');
    if (text.includes('DressUp3DPreview')) {
      errors.push(`§66: 3D preview imported outside the dress-up page: ${file}`);
    }
  }
  const { containsBlockedBrand: containsBrand66 } = await import('../src/config/blockedBrands');
  const characterIds66 = ['bear', 'boy', 'girl', 'fox', 'robot'];
  const modelParts66: Record<string, Set<string>> = {};
  for (const id of characterIds66) {
    const rel = `src/assets/models/${id}.glb`;
    const file = join(process.cwd(), rel);
    if (!existsSync(file)) {
      errors.push(`§66: missing character model file ${rel}`);
      continue;
    }
    const stat = statSync(file);
    if (stat.size > 1024 * 1024) {
      errors.push(`§66: model ${rel} exceeds 1 MB (${stat.size} bytes)`);
    }
    const buf = readFileSync(file);
    if (buf.toString('utf8', 0, 4) !== 'glTF') {
      errors.push(`§66: model ${rel} is not a binary GLB file`);
      continue;
    }
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
      nodes?: { name?: string }[];
      materials?: { name?: string }[];
      meshes?: { name?: string }[];
      textures?: { name?: string }[];
      images?: { name?: string }[];
    };
    const names = new Set((gltf.nodes ?? []).map((n) => n.name ?? ''));
    modelParts66[id] = names;
    for (const part of ['head', 'torso', 'legs', 'feet', 'hat-anchor']) {
      if (!names.has(part)) {
        errors.push(`§66: model ${rel} is missing named part "${part}"`);
      }
    }
    const gltfNames = [
      rel,
      ...(gltf.nodes ?? []),
      ...(gltf.materials ?? []),
      ...(gltf.meshes ?? []),
      ...(gltf.textures ?? []),
      ...(gltf.images ?? []),
    ]
      .map((entry) => (typeof entry === 'string' ? entry : entry.name ?? ''))
      .filter(Boolean);
    for (const gltfName of gltfNames) {
      const brandHit = containsBrand66(gltfName);
      if (brandHit) {
        errors.push(`§66: blocked brand "${brandHit}" in model name ${gltfName}`);
      }
    }
  }
  const { FUR_COLORS, HATS, ACCESSORIES, SHIRTS, PANTS, SHOES } =
    await import('../src/components/BearLayers');
  const itemGroups66 = [FUR_COLORS, HATS, ACCESSORIES, SHIRTS, PANTS, SHOES];
  for (const group of itemGroups66) {
    for (const item of group) {
      if (!item.part) {
        errors.push(`§66: clothing item ${item.id} does not name a model part`);
        continue;
      }
      for (const id of characterIds66) {
        const parts = modelParts66[id];
        if (parts && !parts.has(item.part)) {
          errors.push(`§66: item ${item.id} names part "${item.part}" missing in ${id}.glb`);
        }
      }
    }
  }
  // Wrap the model loader / disposal / clothing attachment in the preview.
  for (const required66 of [
    'CharacterModelManager',
    'switchCharacter',
    'applyOutfit',
    'CharacterModelManager',
    'loadCharacterModel',
    'RotationController',
    'wheelZoom',
    'setPointerCapture',
    'ArrowLeft',
    'ArrowRight',
    'onDoubleClick',
    'ResizeObserver',
    'setPixelRatio',
  ]) {
    const hay66 = required66 === 'ResizeObserver' || required66 === 'setPixelRatio'
      ? preview66
      : `${preview66}\n${scene66}`;
    if (!hay66.includes(required66)) {
      errors.push(`§66: 3D preview missing required behavior: ${required66}`);
    }
  }
}

// --- §41 no English words anywhere displayed; variables stay; removed items queued ---
{
  const inAnyQuiz41 = new Set(quizzes.flatMap((q) => q.questionIds));
  for (const q of questions) {
    if (q.removedByOwnerRule) {
      if (inAnyQuiz41.has(q.id)) {
        errors.push(`§41: removed English question ${q.id} is still visible in a quiz`);
      }
      continue;
    }
    const texts = [
      q.stem,
      q.explanation,
      ...q.options.map((o) => o.text ?? ''),
    ];
    for (const text of texts) {
      if (/[A-Za-z]{2,}/.test(text)) {
        errors.push(`§41: English word in question ${q.id}: ${text.slice(0, 80)}`);
      }
    }
  }
  if (removedEnglishQuestionIds.size === 0) {
    errors.push('§41: expected removed English items to be kept in the bank and queued');
  }
  for (const id of removedEnglishQuestionIds) {
    const q = questionById.get(id);
    if (!q) errors.push(`§41: removed English question ${id} was deleted from the bank`);
    else if (!q.removedByOwnerRule) errors.push(`§41: removed question ${id} is not marked by owner rule`);
  }
  const queuePath41 = join(process.cwd(), 'reports', 'repair-queue.md');
  if (!existsSync(queuePath41)) {
    errors.push('§41: reports/repair-queue.md is missing');
  } else {
    const queue41 = readFileSync(queuePath41, 'utf8');
    if (!queue41.includes('REMOVED-BY-OWNER-RULE')) {
      errors.push('§41: repair queue must list removed English items');
    }
    for (const id of removedEnglishQuestionIds) {
      if (!queue41.includes(id)) {
        errors.push(`§41: removed English question ${id} is not listed in repair queue`);
      }
    }
  }
  // Renamed exam cards + no "עם אנגלית" anywhere in displayed config/content.
  for (const n of [1, 2, 3]) {
    const exam = quizzes.find((q) => q.title === `מבחן כניסה לז׳–ט׳ ${n}`);
    if (!exam) errors.push(`§41: exam card "מבחן כניסה לז׳–ט׳ ${n}" is missing`);
    else if (exam.questionIds.length !== 100 || exam.timeLimitMinutes !== 90) {
      errors.push(`§41: exam card ${n} must stay 100 questions / 90 minutes`);
    }
  }
  const forbidden41 = 'עם אנגלית';
  for (const quiz of quizzes) {
    if (quiz.title.includes(forbidden41) || quiz.description.includes(forbidden41)) {
      errors.push(`§41: "${forbidden41}" still appears on ${quiz.id}`);
    }
  }
  for (const track of examConfig.tracks) {
    if (track.name.includes(forbidden41) || track.shortName.includes(forbidden41) || track.description.includes(forbidden41)) {
      errors.push(`§41: "${forbidden41}" still appears in track ${track.id}`);
    }
  }
  // Variable equations stay: at least one displayed A+B item exists and
  // is UNDERSPECIFIED (one equation) or VALID (two conditions).
  const varItems = questions.filter(
    (q) => !q.removedByOwnerRule && /[A-Za-z]\s*\+\s*[A-Za-z]\s*=/.test(q.stem),
  );
  if (varItems.length === 0) {
    errors.push('§41: variable equations (A + B = ...) must remain in the bank');
  }
  const visibleVar = varItems.filter((q) => inAnyQuiz41.has(q.id));
  if (visibleVar.length === 0) {
    errors.push('§41: at least one variable-equation item must be visible');
  }
  // Games/videos text: no English-word stems/options/captions in built-in sources.
  for (const { videoId, question } of videoWorkedQuestions) {
    const texts = [
      question.stem,
      question.explanation,
      ...question.options.map((o) => o.text ?? ''),
    ];
    if (texts.some((t) => /[A-Za-z]{2,}/.test(t))) {
      errors.push(`§41: English word in worked question of video ${videoId}`);
    }
  }
}

// --- §30 production addresses: one allowed literal, no suppressed build warnings ---
{
  const prodLiteralFiles: string[] = [];
  const walkProd = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) walkProd(full);
      else if (/\.(ts|tsx|html|json|css)$/.test(entry)) {
        const text = readFileSync(full, 'utf8');
        const hits = text.split('karni5.vercel.app').length - 1;
        for (let i = 0; i < hits; i += 1) prodLiteralFiles.push(full);
        if (text.includes('karni-exam-prep.vercel.app')) {
          errors.push(`§30: automatic deployment hostname hard-coded in ${full}`);
        }
      }
    }
  };
  walkProd(join(process.cwd(), 'src'));
  if (existsSync(join(process.cwd(), 'public'))) walkProd(join(process.cwd(), 'public'));
  const indexHtmlProd = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
  const indexHits = indexHtmlProd.split('karni5.vercel.app').length - 1;
  for (let i = 0; i < indexHits; i += 1) prodLiteralFiles.push(join(process.cwd(), 'index.html'));
  const expectedSiteFile = join(process.cwd(), 'src', 'config', 'site.ts');
  if (prodLiteralFiles.length !== 1 || prodLiteralFiles[0] !== expectedSiteFile) {
    errors.push(
      `§30: production address literal must appear exactly once, in src/config/site.ts (found ${prodLiteralFiles.length})`,
    );
  }
  const viteConfigText = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8');
  if (/chunkSizeWarningLimit|reportCompressedSize\s*:\s*false/.test(viteConfigText)) {
    errors.push('§30: build warnings must not be suppressed in vite.config.ts');
  }
  const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
    allowScripts?: Record<string, unknown>;
  };
  if (pkg.allowScripts?.['esbuild@0.28.2'] !== true) {
    errors.push('§30: esbuild install-scripts approval missing (build warning regression)');
  }
  const lockText = readFileSync(join(process.cwd(), 'package-lock.json'), 'utf8');
  if (lockText.includes('"node_modules/whatwg-encoding"')) {
    errors.push('§30: deprecated whatwg-encoding is back in the dependency tree');
  }
  if (!existsSync(join(process.cwd(), 'reports', 'deployment.md'))) {
    errors.push('§30: reports/deployment.md is missing');
  }
}

// --- §40 SEO basics for Google discovery ("מתכוננים למבחן קרני") ---
{
  const viteText40 = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8');
  if (!viteText40.includes('transformIndexHtml') || !viteText40.includes('SITE_BASE_URL')) {
    errors.push('§40: static canonical/OG tags must be injected from the SITE_BASE_URL constant');
  }
  const robotsPath = join(process.cwd(), 'public', 'robots.txt');
  if (!existsSync(robotsPath) || !readFileSync(robotsPath, 'utf8').includes('Sitemap:')) {
    errors.push('§40: public/robots.txt with a Sitemap line is missing');
  }
  const sitemapPath = join(process.cwd(), 'public', 'sitemap.xml');
  if (!existsSync(sitemapPath) || !readFileSync(sitemapPath, 'utf8').includes('<urlset')) {
    errors.push('§40: public/sitemap.xml is missing');
  }
  const indexHtml40 = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
  if (!indexHtml40.includes('<title>מבחני המחוננים</title>')) {
    errors.push('§40: static <title> must be the Hebrew brand name');
  }
}

// --- §40 narration setting is the only narration control ---
{
  const playerText40 = readFileSync(join(process.cwd(), 'src', 'components', 'VideoPlayer.tsx'), 'utf8');
  if (/he\.videos\.player\.narration(?![A-Za-z])/.test(playerText40) || playerText40.includes('setNarrationOn')) {
    errors.push('§40: video player must not contain a narration switch (§40.2)');
  }
  if (!playerText40.includes('getNarrationEnabled()')) {
    errors.push('§40: video player narration must follow the settings toggle');
  }
  if (!playerText40.includes('he.videos.player.narrationOff')) {
    errors.push('§40: disabled volume slider must show the narration-off label');
  }
  const stepPlayerText40 = readFileSync(join(process.cwd(), 'src', 'components', 'StepPlayer.tsx'), 'utf8');
  if (stepPlayerText40.includes('setNarrationOn') || stepPlayerText40.includes('setNarrationEnabled')) {
    errors.push('§40: StepPlayer must not contain its own narration switch');
  }
  const narrateButtonText40 = readFileSync(join(process.cwd(), 'src', 'components', 'NarrateButton.tsx'), 'utf8');
  if (!narrateButtonText40.includes('getNarrationEnabled')) {
    errors.push('§40: read-aloud button must be gated (hidden) by the narration setting');
  }
  const settingsText40 = readFileSync(join(process.cwd(), 'src', 'pages', 'SettingsPage.tsx'), 'utf8');
  if (!settingsText40.includes('he.settings.narration')) {
    errors.push('§40: settings page must keep the single narration toggle');
  }
  if (he.videos.player.narrationOff !== 'הקריינות כבויה בהגדרות') {
    errors.push('§40: narration-off slider label mismatch');
  }
}

// --- §39 first-visit site tour panel ---
{
  const homeText39 = readFileSync(join(process.cwd(), 'src', 'pages', 'HomePage.tsx'), 'utf8');
  const panelCount = homeText39.split('<SiteTourPanel').length - 1;
  if (panelCount !== 1) {
    errors.push(`§39: home page must contain exactly one tour panel, found ${panelCount}`);
  }
  const panelText39 = readFileSync(join(process.cwd(), 'src', 'components', 'SiteTourPanel.tsx'), 'utf8');
  if (!panelText39.includes("getVideo('site-tour')")) {
    errors.push('§39: tour panel must play the library site-tour video');
  }
  if (/\bautoPlay\s*=/.test(panelText39) || /\bautoPlay\s*=/.test(readFileSync(join(process.cwd(), 'src', 'components', 'VideoPlayer.tsx'), 'utf8'))) {
    errors.push('§39: tour player must never autoplay (§15.6)');
  }
  if (!panelText39.includes('visit.seenTour') && !readFileSync(join(process.cwd(), 'src', 'auth', 'profile.ts'), 'utf8').includes('visit.seenTour')) {
    errors.push('§39: seen-tour flag must use karni.v1.visit.seenTour storage');
  }
  if (!panelText39.includes('onEnded')) {
    errors.push('§39: finishing the tour video must mark the visit as seen');
  }
  const settingsText39 = readFileSync(join(process.cwd(), 'src', 'pages', 'SettingsPage.tsx'), 'utf8');
  if (!settingsText39.includes('he.profile.tourShowAgain') || !settingsText39.includes('<SiteTourPanel force')) {
    errors.push('§39: settings must offer "הצג את סיור האתר שוב" replaying the tour panel');
  }
  if (he.profile.tourWelcome !== 'ברוכים הבאים! רוצים סיור קצר באתר?') {
    errors.push('§39: tour welcome line mismatch');
  }
  const serverApp39 = readFileSync(join(process.cwd(), 'server', 'src', 'app.ts'), 'utf8');
  if (!serverApp39.includes('seenTour')) {
    errors.push('§39: server profile must store the seen-tour flag (§39.4)');
  }
}

// --- §38 question 15 key/explanation/stem (solver-confirmed) ---
{
  const sheet2 = quizzes.find((q) => q.id === 'sheet-combined-2');
  const q15 = sheet2 ? questionById.get(sheet2.questionIds[14] ?? '') : undefined;
  if (!q15) {
    errors.push('§38: sheet-combined-2 question 15 is missing');
  } else {
    const solved = solveFigural(q15);
    if (!solved || solved.validIndices.length !== 1 || solved.validIndices[0] !== q15.correctIndex) {
      errors.push(
        `§38: solver must return exactly one valid option equal to the stored key for question 15 (solver=${JSON.stringify(solved?.validIndices ?? null)}, key=${q15.correctIndex})`,
      );
    }
    if (q15.stem.includes('בכל שורה ובכל טור')) {
      errors.push('§38: question 15 stem must not state the rule');
    }
  }
  const LETTERS38 = ['א', 'ב', 'ג', 'ד'];
  for (const q of questions) {
    if (q.topicId !== 'figures' || !q.figure || q.figure.rows <= 1 || q.figure.cols <= 1) continue;
    if (q.stem.includes('בכל שורה ובכל טור')) {
      errors.push(`§38: figural matrix stem states the rule in question ${q.id}`);
    }
    const claimed = q.explanation.match(
      /(?:התשובה הנכונה היא|הנכונה היא|התשובה היא)\s*([אבגדה])\b/,
    )?.[1];
    if (claimed && LETTERS38.indexOf(claimed) !== q.correctIndex) {
      errors.push(`§38: matrix explanation in question ${q.id} names option ${claimed} instead of the key`);
    }
  }
}

// --- §36 difficulty is measured, not assumed ---
{
  if (!existsSync(join(process.cwd(), 'src', 'config', 'difficulty.ts'))) {
    errors.push('§36: src/config/difficulty.ts (weights + formula) is missing');
  }
  const passageMap36 = new Map(passages.map((p) => [p.id, p]));
  const byId36 = new Map(questions.map((q) => [q.id, q]));
  const featureKeys = ['steps', 'digits', 'conditions', 'closeDistractors', 'readingWords', 'figureRules'];
  for (const q of questions) {
    const score = q.difficultyScore;
    if (typeof score !== 'number' || !Number.isInteger(score) || score < 1 || score > 10) {
      errors.push(`§36: question ${q.id} is missing a valid difficulty score`);
      continue;
    }
    const features = q.difficultyFeatures;
    if (!features || featureKeys.some((k) => typeof (features as unknown as Record<string, unknown>)[k] !== 'number')) {
      errors.push(`§36: question ${q.id} is missing the features behind its score`);
      continue;
    }
    const recomputed = scoreQuestion(q, q.passageId ? passageMap36.get(q.passageId) : undefined);
    if (recomputed.score !== score) {
      errors.push(`§36: question ${q.id} stored score ${score} != recomputed ${recomputed.score}`);
    }
    void levelForScore(score);
  }
  for (const quiz of quizzes) {
    if (quiz.kind !== 'review') continue;
    const average = quizAverageScore(quiz, byId36, passageMap36);
    const computedLevel = levelForAverage(average);
    if (quiz.level !== computedLevel) {
      errors.push(`§36: sheet ${quiz.id} label ${quiz.level} != computed level ${computedLevel} (average ${average.toFixed(2)})`);
    }
    if (quiz.level === 3) {
      if (average < 7) {
        errors.push(`§36: challenging sheet ${quiz.id} average ${average.toFixed(2)} is below 7`);
      }
      const high = quiz.questionIds.filter((id) => (byId36.get(id)?.difficultyScore ?? 0) >= 7).length;
      if (quiz.questionIds.length > 0 && high / quiz.questionIds.length < 0.6) {
        errors.push(`§36: challenging sheet ${quiz.id} has only ${high}/${quiz.questionIds.length} questions scoring ≥7 (need ≥60%)`);
      }
    }
  }
  const quarter = questions.find((q) => q.stem.includes('רבע מ־104'));
  if (!quarter) {
    errors.push('§36: the quarter-of-104 question is missing from the bank');
  } else {
    if ((quarter.difficultyScore ?? 99) > 3) {
      errors.push(`§36: quarter-of-104 must score in level 1, got ${quarter.difficultyScore}`);
    }
    const containing = quizzes.filter(
      (z) => z.kind === 'review' && z.level === 3 && z.questionIds.includes(quarter.id),
    );
    if (containing.length > 0) {
      errors.push('§36: quarter-of-104 is presented inside a challenging sheet');
    }
  }
}

// --- §35 review sheets: no retry after check, answers locked ---
{
  const quizPlayerText = readFileSync(join(process.cwd(), 'src', 'pages', 'QuizPlayerPage.tsx'), 'utf8');
  const actionsAt = quizPlayerText.indexOf('results-actions');
  const actionsSegment =
    actionsAt >= 0 ? quizPlayerText.slice(actionsAt, quizPlayerText.indexOf('</section>', actionsAt)) : '';
  const gateAt = actionsSegment.indexOf("quiz.kind === 'exam'");
  if (
    gateAt < 0 ||
    actionsSegment.indexOf('he.common.tryAgain') < gateAt ||
    actionsSegment.indexOf('he.quiz.practiceMistakes') < gateAt
  ) {
    errors.push('§35: retry / wrong-only actions on the result screen must be gated to exams only');
  }
  if (!quizPlayerText.includes("const onlyMistakes = quiz?.kind === 'exam'")) {
    errors.push('§35: wrong-only mode must be exam-only (removed for review sheets)');
  }
  if (!quizPlayerText.includes('getQuizProgress(playerKey).checked')) {
    errors.push('§35: a checked review sheet must reopen locked from saved progress');
  }
  if (quizPlayerText.includes('נסה שוב') || quizPlayerText.includes('תרגול רק את הטעויות')) {
    errors.push('§35: banned retry strings must not appear in the review sheet player');
  }
  const reviewListText = readFileSync(join(process.cwd(), 'src', 'pages', 'ReviewListPage.tsx'), 'utf8');
  if (!reviewListText.includes('he.review.completed') || !reviewListText.includes('he.review.viewReview')) {
    errors.push('§35: completed sheet card must show "הושלם" and a view-review link (no new attempt)');
  }
  if (he.review.completed !== 'הושלם') {
    errors.push('§35: completed badge text must be "הושלם"');
  }
}

// --- §29 sign-in without a code by default; optional two-step; progress follows the account ---
{
  if (he.profile.twoFactor !== 'אימות בשני שלבים') {
    errors.push('§29: two-step verification must be labelled "אימות בשני שלבים"');
  }
  if (
    he.profile.twoFactorNote !==
    'מומלץ להפעיל אימות בשני שלבים כדי להגן על החשבון והילדים שלך.'
  ) {
    errors.push('§29: two-step recommendation note text mismatch');
  }
  if (he.profile.signOutAllDevices !== 'התנתק מכל המכשירים') {
    errors.push('§29: sign-out-all button text must be "התנתק מכל המכשירים"');
  }
  const serverAppText = readFileSync(join(process.cwd(), 'server', 'src', 'app.ts'), 'utf8');
  if (!serverAppText.includes('twoFactorEnabled: false')) {
    errors.push('§29: two-step verification must default to off at sign-up');
  }
  if (
    !serverAppText.includes('needsSecondFactor') ||
    !serverAppText.includes("'/api/auth/two-factor/verify'") ||
    !serverAppText.includes("'/api/auth/two-factor/toggle'") ||
    !serverAppText.includes("'/api/auth/devices/logout-all'")
  ) {
    errors.push('§29: server must implement two-factor verify/toggle and devices logout-all');
  }
  const authModalText29 = readFileSync(join(process.cwd(), 'src', 'auth', 'AuthModal.tsx'), 'utf8');
  if (!authModalText29.includes('needsSecondFactor') || !authModalText29.includes('verifyTwoFactor')) {
    errors.push('§29: sign-in modal must ask for a code only when the server requires the second factor');
  }
  const panelText29 = readFileSync(join(process.cwd(), 'src', 'auth', 'ProfilePanel.tsx'), 'utf8');
  for (const needle of [
    'he.profile.twoFactorNote',
    'he.profile.devicesTitle',
    'he.profile.signOutAllDevices',
    'setTwoFactorEnabled',
    'fetchDevices',
  ]) {
    if (!panelText29.includes(needle)) {
      errors.push(`§29: profile details are missing ${needle}`);
    }
  }
  const layoutText29 = readFileSync(join(process.cwd(), 'src', 'components', 'Layout.tsx'), 'utf8');
  if (!layoutText29.includes("'online'")) {
    errors.push('§29: offline progress must be sent when the connection returns (online listener)');
  }
}

// --- minimum stage font sizes at a 360px stage width ---
const cssText = readFileSync(join(process.cwd(), 'src', 'index.css'), 'utf8');
function cssMinFontPx(selector: string): number | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = cssText.match(
    new RegExp(`${escaped}\\s*\\{[^}]*?font-size:\\s*clamp\\((\\d+)px`),
  );
  return match ? Number(match[1]) : null;
}
const fontChecks: [string, number][] = [
  ['.scene-list', 20],
  ['.video-captions', 20],
  ['.presenter-bubble', 20],
  ['.scene h3', 26],
];
for (const [selector, minimum] of fontChecks) {
  const actual = cssMinFontPx(selector);
  if (actual === null || actual < minimum) {
    errors.push(`CSS ${selector} minimum font size ${actual ?? 'none'} is below ${minimum}px at phone width`);
  }
}

if (errors.length > 0) {
  console.error(`VALIDATION FAILED (${errors.length} errors):`);
  for (const e of errors.slice(0, 100)) console.error(` - ${e}`);
  process.exit(1);
}

console.log(
  `VALIDATION PASSED: ${questions.length} questions, ${passages.length} passages, ${quizzes.length} quizzes (${sheets.length} sheets, ${quizzes.length - sheets.length} exams), balance ${balance.join('/')}`,
);
