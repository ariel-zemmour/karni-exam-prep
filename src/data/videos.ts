import { externalVideos } from '../content/videos/external';
import { he } from '../i18n/he';
import { buildStructuredExplanation } from '../lib/explanation';
import {
  generateArithmetic,
  generateFigureQuestion,
  generateLogic,
  generateSeries,
  generateVerbal,
  generateWordProblem,
} from '../lib/generators';
import type { RawQuestion } from '../lib/generators';
import { makeRng } from '../lib/rng';
import { generateReadingPassage, generateSentence } from '../lib/textGenerators';
import { captionDurationMs } from '../lib/videoTimeline';
import type { Difficulty, FigureSpec, Question } from '../types';
import { questions, quizzes as allQuizzesForVideos } from './content';
import { VIDEO_OUTLINE, VIDEO_SERIES } from './videosOutline';
import type { VideoOutlineEntry, VideoSeriesDef } from './videosOutline';
import type { ContentSet, TopicId } from '../config/exam';

export { VIDEO_SERIES };
export type { VideoSeriesDef };

export type VideoAudience = 'kids' | 'teens' | 'parents';
export type VideoTrack = 'stage-a' | 'stage-b' | 'general';
export type VideoSourceType = 'builtin' | 'file' | 'external';

export type VideoFormat = 'animated' | 'presenter';
export type BearPose = 'happy' | 'thinking' | 'cheering' | 'explaining' | 'sleepy';

export interface SceneCommon {
  caption: string;
  duration: number;
  /** Stable scene id, e.g. "series-constant-difference-sc07" (audio file naming). */
  id?: string;
  /** Spoken narration line (presenter format). Falls back to caption. */
  narration?: string;
  /** Bear pose for presenter scenes. */
  pose?: BearPose;
}

export type VideoScene =
  | (SceneCommon & { kind: 'title'; text: string; subtext?: string })
  | (SceneCommon & { kind: 'speech'; text: string })
  | (SceneCommon & { kind: 'bullets'; title?: string; items: string[] })
  | (SceneCommon & { kind: 'checklist'; title?: string; items: string[] })
  | (SceneCommon & { kind: 'recap'; items: string[] })
  | (SceneCommon & { kind: 'example'; title?: string; lines: string[]; ltr?: boolean })
  | (SceneCommon & {
      kind: 'analogy';
      a: string;
      b: string;
      c: string;
      answer: string;
      relation: string;
      revealAnswer?: boolean;
    })
  | (SceneCommon & { kind: 'figureSeries'; figure: FigureSpec; nextFigure?: FigureSpec })
  | (SceneCommon & { kind: 'compare'; good: string[]; bad: string[] })
  | (SceneCommon & { kind: 'clock'; text: string })
  | (SceneCommon & { kind: 'closing'; text: string })
  | (SceneCommon & {
      kind: 'workedExample';
      problem: string;
      figure?: FigureSpec;
      stepLabel: string;
      stepIndex: number;
      stepCount: number;
    })
  | (SceneCommon & {
      kind: 'eliminate';
      options: { text?: string; figure?: FigureSpec }[];
      correctIndex: number;
      wrongIndex: number;
    })
  | (SceneCommon & {
      kind: 'thinkPause';
      problem?: string;
      lines?: string[];
      figure?: FigureSpec;
      analogy?: { a: string; b: string; c: string };
    });

export type VideoSource =
  | { type: 'builtin' }
  | { type: 'file'; src: string; poster?: string; captionsUrl?: string }
  | { type: 'external'; embedUrl: string; videoId: string };

export interface VideoEntry {
  id: string;
  title: string;
  description: string;
  seriesId: string;
  audience: VideoAudience;
  track: VideoTrack;
  /** §56.1: content set ('karni' | 'gifted') — the library filter field. */
  contentTrack?: ContentSet;
  icon: string;
  durationSeconds: number;
  takeaways: string[];
  bullets: string[];
  transcript: string;
  practiceQuizIds: string[];
  quizQuestionIds: string[];
  source: VideoSource;
  scenes: VideoScene[];
  /** "animated" = classic built-in scenes; "presenter" = bear + slide slideshow. */
  format: VideoFormat;
}

const SERIES_RECAP: Record<string, string[]> = {
  s1: [
    'המבחן בודק חשיבה ולא שינון של חומר',
    'אפשר לדלג על שאלה קשה ולחזור אליה בסוף',
    'הערך שלכם אינו תלוי בציון אחד',
  ],
  s2: [
    'קוראים לאט ומבינים לפני שבוחרים',
    'מפסלים אפשרויות ומשאירים את הסבירות',
    'מנהלים את הזמן ומסמנים שאלות לדילוג',
  ],
  s3: [
    'קוראים את הקטע כולו לפני שעונים',
    'מחפשים ראיה מפורשת בכל שאלה',
    'מסיקים רק מה שנובע מן הנתונים שבקטע',
  ],
  s4: [
    'פותרים שלב אחר שלב ובודקים בדרך',
    'אחוזים הם חלק מן הכמות הכוללת',
    'כותבים קודם תרגיל מסודר ורק אז מחשבים',
  ],
  s5: [
    'לכל שאלה יש חוקיות אחת שצריך למצוא',
    'מנסחים את החוק במילים לפני הבחירה',
    'בודקים שהתשובה מתאימה לכל הנתונים',
  ],
  s6: [
    'תרגול קצר וקבוע עדיף על לחץ מתמשך',
    'מחזקים מאמץ ולא רק תשובה נכונה',
    'בודקים פרטים רשמיים באתר משרד החינוך',
  ],
};

function difficultyForSeries(seriesId: string): Difficulty {
  if (seriesId === 's5') return 3;
  if (seriesId === 's1' || seriesId === 's2') return 1;
  return 2;
}

function shortLabel(text: string): string {
  const head = text.split(/[,;:—]/)[0].trim();
  const base = head.length > 0 ? head : text.trim();
  if (base.length <= 38) return base;
  const cut = base.slice(0, 38);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function sceneDuration(caption: string, audience: VideoAudience): number {
  const base = captionDurationMs(caption, audience === 'kids' ? 750 : 380);
  // Child scenes stay on screen at least 7 seconds so every caption can
  // be read fully; older audiences use the faster neutral pace.
  return (audience === 'kids' ? Math.max(base, 7000) : base) / 1000;
}

/**
 * §31.6 tone variants. Ages 12–14 get a mature, neutral register:
 * the outline's friendly child phrasing is neutralized here at build
 * time, and the closing is neutral. Ages 9–11 keep the friendly style
 * from §15.8. The stored outline text itself is unchanged.
 */
function matureTone(text: string): string {
  return text
    .replaceAll('שלום! אני הדובי של האתר. היום ', 'בשיעור זה ')
    .replaceAll('בואו נטייל בין הפרקים ונראה', 'נעבור בין הפרקים ונראה')
    .replaceAll('בואו נסייר יחד באתר ונראה', 'נעבור על מבנה האתר ונראה')
    .replaceAll('בואו נעבור על יום המבחן', 'נעבור על יום המבחן')
    .replaceAll('בואו נראה', 'נראה')
    .replaceAll('בואו נסכם במילים אחרות את מה שלמדנו היום. ', 'נסכם בקצרה. ');
}

function buildEntryText(
  entry: { hook: string; intro: string; bullets: string[]; tip: string; desc: string; title: string },
  audience: VideoAudience,
): { hook: string; intro: string; bullets: string[]; tip: string; desc: string; title: string } {
  if (audience !== 'teens') return entry;
  return {
    hook: matureTone(entry.hook),
    intro: matureTone(entry.intro),
    bullets: entry.bullets.map(matureTone),
    tip: matureTone(entry.tip),
    desc: matureTone(entry.desc),
    title: entry.title,
  };
}

function parseAnalogy(
  raw: RawQuestion,
): { a: string; b: string; c: string; answer: string } | null {
  const correctText = raw.options[raw.correctIndex]?.text;
  if (!correctText) return null;
  if (raw.stem.includes('אנלוגיה:')) {
    const pairText = raw.stem.split('אנלוגיה:')[1]?.split('—')[0]?.trim() ?? '';
    const [a, b] = pairText.split(':').map((s) => s.trim());
    const [c, answer] = correctText.split(':').map((s) => s.trim());
    if (a && b && c && answer) return { a, b, c, answer };
    return null;
  }
  if (raw.stem.includes('=')) {
    const [left, right] = raw.stem.split('=');
    const [a, b] = left.split(':').map((s) => s.trim());
    const [c] = right.split(':').map((s) => s.trim());
    if (a && b && c) return { a, b, c, answer: correctText };
  }
  return null;
}

function generateWorkedQuestion(entry: VideoOutlineEntry): {
  question: Question;
  passageText?: string;
} {
  const difficulty = difficultyForSeries(entry.seriesId);
  const rng = makeRng(`video-worked-${entry.id}`);
  let raw: RawQuestion;
  let passageText: string | undefined;

  switch (entry.quizTopic) {
    case 'arithmetic':
      raw = generateArithmetic(rng, difficulty);
      break;
    case 'wordproblems':
      raw = generateWordProblem(rng, difficulty);
      break;
    case 'series':
      raw = generateSeries(rng, difficulty);
      break;
    case 'figures':
      raw = generateFigureQuestion(rng, difficulty);
      break;
    case 'sentences':
      raw = generateSentence(rng, difficulty);
      break;
    case 'logic':
      raw = generateLogic(rng, difficulty);
      break;
    case 'reading': {
      const passage = generateReadingPassage(rng, difficulty);
      passageText = passage.text;
      raw = passage.questions[0];
      break;
    }
    case 'verbal':
    default:
      raw = generateVerbal(rng, difficulty);
      break;
  }

  return {
    passageText,
    question: {
      id: `video-q-${entry.id}`,
      topicId: raw.topicId,
      track: 'stage-b',
      difficulty: raw.difficulty,
      stem: raw.stem,
      passageId: raw.passageId,
      figure: raw.figure,
      options: raw.options,
      correctIndex: raw.correctIndex,
      explanation: raw.explanation,
      relationLabel:
        raw.relationLabel ?? (raw.topicId === 'reading' ? 'הבנת הנקרא' : undefined),
    },
  };
}

/** Every built-in video's worked-example question, for the answer audit (§18). */
export const videoWorkedQuestions: {
  videoId: string;
  question: Question;
  passageText?: string;
}[] = VIDEO_OUTLINE.map((entry) => {
  const generated = generateWorkedQuestion(entry);
  return {
    videoId: entry.id,
    question: generated.question,
    passageText: generated.passageText,
  };
});

function buildWorkedScenes(
  entry: VideoOutlineEntry,
  audience: VideoAudience,
  presenter: boolean,
): VideoScene[] {
  const { question, passageText } = generateWorkedQuestion(entry);
  const structured = buildStructuredExplanation(question);
  const dur = (caption: string) => sceneDuration(caption, audience);
  const scenarios: VideoScene[] = [];

  const analogy = parseAnalogy(question);
  const problemText = passageText
    ? passageText.slice(0, 220)
    : question.stem;

  // Problem scene.
  if (question.figure) {
    scenarios.push({
      kind: 'figureSeries',
      figure: question.figure,
      caption: structured.goal,
      duration: dur(structured.goal),
    });
  } else if (analogy) {
    scenarios.push({
      kind: 'analogy',
      a: analogy.a,
      b: analogy.b,
      c: analogy.c,
      answer: analogy.answer,
      relation: question.explanation,
      revealAnswer: false,
      caption: structured.goal,
      duration: dur(structured.goal),
    });
  } else {
    scenarios.push({
      kind: 'example',
      lines: [problemText],
      caption: structured.goal,
      duration: dur(structured.goal),
    });
  }

  // Presenter format: the bear asks the child to think before the solution.
  if (presenter) {
    const thinkScene: VideoScene = question.figure
      ? {
          kind: 'thinkPause',
          figure: question.figure,
          caption: he.presenter.thinkPrompt,
          duration: 5,
        }
      : analogy
        ? {
            kind: 'thinkPause',
            analogy: { a: analogy.a, b: analogy.b, c: analogy.c },
            caption: he.presenter.thinkPrompt,
            duration: 5,
          }
        : {
            kind: 'thinkPause',
            lines: [problemText],
            caption: he.presenter.thinkPrompt,
            duration: 5,
          };
    scenarios.push(thinkScene);
  }

  // Step-by-step scenes (problem card + highlighted step label).
  const stepScenes = structured.steps.slice(0, 3);
  stepScenes.forEach((stepText, i) => {
    scenarios.push({
      kind: 'workedExample',
      problem: problemText,
      figure: question.figure,
      stepLabel: shortLabel(stepText),
      stepIndex: i,
      stepCount: stepScenes.length,
      caption: stepText,
      duration: dur(stepText),
    });
  });

  // Why the tempting wrong answer is wrong.
  scenarios.push({
    kind: 'eliminate',
    options: question.options,
    correctIndex: question.correctIndex,
    wrongIndex: structured.wrongIndex,
    caption: structured.eliminate,
    duration: dur(structured.eliminate),
  });

  // Answer scene.
  const correctText = question.options[question.correctIndex]?.text;
  scenarios.push({
    kind: 'example',
    lines: [correctText ?? 'הצורה המסומנת בתשובה הנכונה'],
    caption: structured.conclusion,
    duration: dur(structured.conclusion),
  });

  return scenarios;
}

const POSE_BY_KIND: Record<VideoScene['kind'], BearPose> = {
  title: 'happy',
  speech: 'explaining',
  bullets: 'explaining',
  checklist: 'explaining',
  example: 'explaining',
  analogy: 'explaining',
  figureSeries: 'explaining',
  compare: 'explaining',
  clock: 'explaining',
  workedExample: 'explaining',
  eliminate: 'explaining',
  thinkPause: 'thinking',
  recap: 'happy',
  closing: 'cheering',
};

function buildScenes(
  entry: VideoOutlineEntry,
): { scenes: VideoScene[]; takeaways: string[]; format: VideoFormat } {
  // The "מכירים את המבחן" concept series keeps the animated format; every
  // skill-teaching series uses the presenter (bear + slide) format.
  const format: VideoFormat = entry.seriesId === 's1' ? 'animated' : 'presenter';
  const audience: VideoAudience =
    entry.seriesId === 's6' ? 'parents' : entry.seriesId === 's5' || entry.seriesId === 's4' ? 'teens' : 'kids';
  const text = buildEntryText(entry, audience);
  const dur = (caption: string) => sceneDuration(caption, audience);
  const recapItems = SERIES_RECAP[entry.seriesId] ?? SERIES_RECAP.s1;

  const scenes: VideoScene[] = [
    {
      kind: 'title',
      text: text.title,
      subtext: text.desc,
      caption: text.hook,
      duration: dur(text.hook),
    },
    {
      kind: 'speech',
      text: he.videos.tryFirst,
      caption: text.intro,
      duration: dur(text.intro),
    },
  ];

  for (const bullet of text.bullets) {
    const caption = `חשוב לזכור: ${bullet}`;
    scenes.push({
      kind: 'bullets',
      items: [shortLabel(bullet)],
      caption,
      duration: dur(caption),
    });
  }

  scenes.push(...buildWorkedScenes(entry, audience, format === 'presenter'));

  const recapCaption = `בואו נסכם במילים אחרות את מה שלמדנו היום. ${recapItems[0]}`;
  scenes.push({
    kind: 'recap',
    items: recapItems,
    caption: recapCaption,
    duration: dur(recapCaption),
  });

  const closingText =
    audience === 'parents'
      ? 'תודה על הצפייה. מומלץ לצפות יחד עם המתבגר ולתרגל בנחת ובקביעות.'
      : audience === 'teens'
        ? 'עכשיו נסו את הנושא בדפי התרגול.'
        : 'כל הכבוד! עכשיו נסו בעצמכם בדפי התרגול.';
  const closingCaption =
    audience === 'parents'
      ? 'תודה שהקשבתם עד הסוף. כדאי לצפות שוב יחד עם ילדכם ולתרגל בקצב נעים.'
      : audience === 'teens'
        ? 'עכשיו תורכם לנסות ולגלות לבד.'
        : 'כל הכבוד שהקשבתם עד הסוף. עכשיו תורכם לנסות ולגלות לבד.';
  scenes.push({
    kind: 'closing',
    text: closingText,
    caption: closingCaption,
    duration: dur(closingCaption),
  });

  if (format === 'presenter') {
    scenes.forEach((scene, index) => {
      scene.id = `${entry.id}-sc${String(index + 1).padStart(2, '0')}`;
      scene.narration = scene.caption;
      scene.pose = POSE_BY_KIND[scene.kind];
    });
  }

  return { scenes, takeaways: recapItems, format };
}

function quizIdsForTopic(topic: TopicId, seedText: string): string[] {
  const pool = questions.filter((q) => q.topicId === topic);
  if (pool.length === 0) return [];
  let seed = 0;
  for (let i = 0; i < seedText.length; i += 1) seed += seedText.charCodeAt(i) * (i + 3);
  const picked: string[] = [];
  let cursor = seed % pool.length;
  while (picked.length < 3 && picked.length < pool.length) {
    const candidate = pool[cursor % pool.length];
    if (!picked.includes(candidate.id)) picked.push(candidate.id);
    cursor += 13;
  }
  return picked;
}

function diceId(seedText: string): number {
  const rng = makeRng(seedText);
  return rng.int(1, 100000);
}

const LEGACY_SHEET_ALIASES: Record<string, string> = {
  'sheet-a-reading-1': 'sheet-combined-3',
  'sheet-a-reading-2': 'sheet-combined-9',
  'sheet-a-reading-3': 'sheet-combined-15',
  'sheet-a-reading-4': 'sheet-combined-18',
  'sheet-a-arith-l1-v1': 'sheet-combined-1',
  'sheet-a-arith-l1-v2': 'sheet-combined-2',
  'sheet-a-arith-l2-v1': 'sheet-combined-7',
  'sheet-a-arith-l2-v2': 'sheet-combined-8',
  'sheet-a-arith-l2-v3': 'sheet-combined-9',
  'sheet-a-arith-l3-v1': 'sheet-combined-13',
  'sheet-a-arith-l3-v2': 'sheet-combined-14',
  'sheet-a-mixed-1': 'sheet-combined-4',
  'sheet-a-mixed-2': 'sheet-combined-10',
  'sheet-a-mixed-3': 'sheet-combined-16',
  'sheet-b-verbal-l1': 'sheet-combined-5',
  'sheet-b-verbal-l2': 'sheet-combined-11',
  'sheet-b-verbal-l3': 'sheet-combined-17',
  'sheet-b-sentences-l2': 'sheet-combined-8',
  'sheet-b-sentences-l3': 'sheet-combined-14',
  'sheet-b-wordproblems-l2': 'sheet-combined-10',
  'sheet-b-wordproblems-l3': 'sheet-combined-16',
  'sheet-b-series-l2': 'sheet-combined-11',
  'sheet-b-series-l3': 'sheet-combined-17',
  'sheet-b-figures-l2': 'sheet-combined-12',
  'sheet-b-figures-l3': 'sheet-combined-18',
  'sheet-b-mixed-1': 'sheet-combined-9',
  'sheet-b-mixed-2': 'sheet-combined-15',
  'sheet-b-logic-1': 'sheet-combined-4',
};

function mapLegacySheetId(quizId: string): string {
  return LEGACY_SHEET_ALIASES[quizId] ?? quizId;
}

function buildBuiltinEntry(entry: VideoOutlineEntry): VideoEntry {
  const { scenes, takeaways, format } = buildScenes(entry);
  const durationSeconds = Math.round(scenes.reduce((sum, s) => sum + s.duration, 0));
  const audience: VideoAudience =
    entry.seriesId === 's6' ? 'parents' : entry.seriesId === 's5' || entry.seriesId === 's4' ? 'teens' : 'kids';
  const text = buildEntryText(entry, audience);
  return {
    id: entry.id,
    title: text.title,
    description: text.desc,
    seriesId: entry.seriesId,
    audience,
    track: entry.track,
    contentTrack: 'karni',
    icon: entry.icon,
    durationSeconds,
    takeaways,
    bullets: text.bullets,
    transcript: scenes.map((s) => s.caption).join('\n'),
    practiceQuizIds: entry.practiceQuizIds.map(mapLegacySheetId),
    quizQuestionIds: quizIdsForTopic(entry.quizTopic, `${entry.id}-${diceId(entry.id)}`),
    source: { type: 'builtin' },
    scenes,
    format,
  };
}

const builtinVideos: VideoEntry[] = VIDEO_OUTLINE.map(buildBuiltinEntry);

// ---- §62.3 Gifted presenter videos (one per chapter family) ----
// Original worked examples from the Gifted bank (not the reference
// samples); each teaches one chapter with a worked example and a
// think-pause ("שאלה לחשיבה"). Built from the generated gifted items.
const GIFTED_VIDEO_DEFS: { id: string; chapterId: string; title: string; quizTopic: TopicId }[] = [
  { id: 'gifted-analogy', chapterId: 'analogy-relation', title: 'אנלוגיות עם קשר מוגדר', quizTopic: 'verbal' },
  { id: 'gifted-number-series', chapterId: 'number-series', title: 'סדרות מספרים', quizTopic: 'series' },
  { id: 'gifted-percentages', chapterId: 'percentages', title: 'אחוזים: הנחה ועלייה', quizTopic: 'arithmetic' },
  { id: 'gifted-equation', chapterId: 'one-unknown-equation', title: 'משוואה בנעלם אחד', quizTopic: 'wordproblems' },
  { id: 'gifted-matrix', chapterId: 'matrix-3x3', title: 'מטריצת 3×3', quizTopic: 'figures' },
  { id: 'gifted-defined-operation', chapterId: 'defined-operation', title: 'פעולה מוגדרת על מספרים', quizTopic: 'arithmetic' },
];

const giftedVideos: VideoEntry[] = GIFTED_VIDEO_DEFS.map((def) => {
  const sheet = questions.find(
    (q) => q.contentTrack === 'gifted',
  );
  void sheet;
  const giftedSheet = allQuizzesForVideos.find(
    (q) => q.contentTrack === 'gifted' && q.chapterId === def.chapterId,
  );
  const chapterQuestions = questions.filter(
    (q) => q.contentTrack === 'gifted' && q.chapterId === def.chapterId,
  );
  const firstId = chapterQuestions[0]?.id ?? giftedSheet?.questionIds[0];
  const question = firstId
    ? questions.find((q) => q.id === firstId)
    : undefined;
  const scenes: VideoScene[] = question
    ? ((): VideoScene[] => {
        const structured = buildStructuredExplanation(question);
        const dur = (caption: string) => sceneDuration(caption, 'teens');
        const out: VideoScene[] = [];
        out.push({
          kind: 'title',
          text: def.title,
          subtext: def.title,
          caption: structured.goal,
          narration: structured.goal,
          duration: dur(structured.goal),
        });
        const problemText = question.stem;
        out.push({
          kind: 'example',
          lines: [problemText],
          caption: structured.goal,
          narration: structured.goal,
          duration: dur(structured.goal),
        });
        out.push(
          question.figure
            ? {
                kind: 'thinkPause',
                figure: question.figure,
                caption: he.presenter.thinkPrompt,
                narration: he.presenter.thinkPrompt,
                duration: 5,
              }
            : {
                kind: 'thinkPause',
                lines: [problemText],
                caption: he.presenter.thinkPrompt,
                narration: he.presenter.thinkPrompt,
                duration: 5,
              },
        );
        structured.steps.slice(0, 3).forEach((stepText, i) => {
          out.push({
            kind: 'workedExample',
            problem: problemText,
            figure: question.figure,
            stepLabel: shortLabel(stepText),
            stepIndex: i,
            stepCount: Math.min(3, structured.steps.length),
            caption: stepText,
            narration: stepText,
            duration: dur(stepText),
          });
        });
        out.push({
          kind: 'eliminate',
          options: question.options,
          correctIndex: question.correctIndex,
          wrongIndex: structured.wrongIndex,
          caption: structured.eliminate,
          narration: structured.eliminate,
          duration: dur(structured.eliminate),
        });
        const correctText = question.options[question.correctIndex]?.text;
        out.push({
          kind: 'example',
          lines: [correctText ?? 'התשובה הנכונה'],
          caption: structured.conclusion,
          narration: structured.conclusion,
          duration: dur(structured.conclusion),
        });
        out.push({
          kind: 'recap',
          items: [
            `לומדים את נושא ${def.title}`,
            'פותרים צעד אחד בכל פעם ומחשבים לאט',
            'בודקים כל אפשרות מול החוק שמצאנו',
          ],
          caption: structured.conclusion,
          narration: structured.conclusion,
          duration: dur(structured.conclusion),
        });
        out.push({
          kind: 'closing',
          text: 'נסו עכשיו שאלה דומה בעצמכם.',
          caption: 'נסו עכשיו שאלה דומה בעצמכם.',
          narration: 'נסו עכשיו שאלה דומה בעצמכם.',
          duration: dur('נסו עכשיו שאלה דומה בעצמכם.'),
        });
        return out;
      })()
    : [];
  scenes.forEach((scene, index) => {
    scene.id = `${def.id}-sc${String(index + 1).padStart(2, '0')}`;
    if (!scene.narration) scene.narration = scene.caption;
    scene.pose = POSE_BY_KIND[scene.kind] ?? 'explaining';
  });
  const durationSeconds = Math.round(scenes.reduce((s, sc) => s + sc.duration, 0));
  return {
    id: def.id,
    title: def.title,
    description: `הסבר מחוננים על ${def.title}.`,
    seriesId: 's5',
    audience: 'teens',
    track: 'stage-b',
    contentTrack: 'gifted',
    icon: '🎓',
    durationSeconds,
    takeaways: [
      `לומדים את נושא ${def.title}`,
      'פותרים צעד אחד בכל פעם ומחשבים לאט',
      'בודקים כל אפשרות מול החוק שמצאנו',
    ],
    bullets: [
      `הנושא של הסרטון הוא ${def.title}`,
      'פותרים דוגמה אחת צעד אחר צעד',
      'עוצרים לחשוב לפני הפתרון',
    ],
    transcript:
      scenes.map((s) => s.caption).join('\n') +
      '\nנסו עכשיו שאלה דומה בעצמכם כדי לתרגל את הנושא.',
    practiceQuizIds: giftedSheet ? [giftedSheet.id] : [],
    quizQuestionIds:
      chapterQuestions.length >= 2
        ? chapterQuestions.slice(0, 3).map((q) => q.id)
        : giftedSheet
          ? giftedSheet.questionIds.slice(0, 3)
          : question
            ? [question.id]
            : [],
    source: { type: 'builtin' },
    scenes,
    format: 'presenter',
  };
});

// External entries ship empty (see src/content/videos/external.ts).
// They are mapped here only so that verified future entries appear
// in the catalog with the same shape as built-in entries.
const externalEntries: VideoEntry[] = externalVideos.map((ext) => ({
  id: ext.id,
  title: ext.title,
  description: ext.description,
  seriesId: ext.seriesId,
  audience: ext.audience,
  track: ext.track,
  contentTrack: 'karni',
  icon: ext.icon,
  durationSeconds: ext.durationSeconds,
  takeaways: ext.takeaways,
  bullets: [],
  transcript: ext.transcript,
  practiceQuizIds: ext.practiceQuizIds,
  quizQuestionIds: ext.quizQuestionIds,
  source: { type: 'external', embedUrl: ext.embedUrl, videoId: ext.id },
  scenes: [],
  format: 'animated',
}));

export const videos: VideoEntry[] = [...builtinVideos, ...externalEntries, ...giftedVideos];

export const videoById = new Map(videos.map((v) => [v.id, v]));

export function getVideo(videoId: string): VideoEntry | undefined {
  return videoById.get(videoId);
}

export function getSeriesVideos(seriesId: string): VideoEntry[] {
  return videos.filter((v) => v.seriesId === seriesId);
}

export function getAdjacentVideos(video: VideoEntry): {
  prev?: VideoEntry;
  next?: VideoEntry;
} {
  const siblings = getSeriesVideos(video.seriesId);
  const index = siblings.findIndex((v) => v.id === video.id);
  return {
    prev: index > 0 ? siblings[index - 1] : undefined,
    next: index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : undefined,
  };
}
