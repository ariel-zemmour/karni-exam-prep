import type { WalkthroughStep } from './walkthrough';
import type { Question } from '../types';

const OPTION_LETTERS = ['א', 'ב', 'ג', 'ד'] as const;

export interface StructuredExplanation {
  goal: string;
  steps: string[];
  eliminate: string;
  conclusion: string;
  wrongIndex: number;
}

function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()];
}

function numbersIn(text: string): number[] {
  const matches = text.match(/-?\d+(?:\.\d+)?/g);
  return matches ? matches.map(Number) : [];
}

const FIGURE_SHAPE_NAMES: Record<string, string> = {
  circle: 'עיגול',
  square: 'ריבוע',
  triangle: 'משולש',
  star: 'כוכב',
  diamond: 'מעוין',
  pentagon: 'מחומש',
  hexagon: 'משושה',
  heart: 'לב',
  moon: 'סהר',
  arrow: 'חץ',
};

function correctOptionText(question: QuestionLike): string | undefined {
  const option = question.options[question.correctIndex];
  if (option?.text) return option.text;
  const cell = option?.figure?.cells?.[0];
  if (cell && cell.shapes.length === 1) {
    return FIGURE_SHAPE_NAMES[cell.shapes[0].kind];
  }
  return undefined;
}

function isNumericText(text: string | undefined): boolean {
  return text !== undefined && /^-?\d+(?:\.\d+)?%?$/.test(text.trim());
}

type QuestionLike = Pick<
  Question,
  'topicId' | 'stem' | 'options' | 'correctIndex' | 'explanation' | 'figure'
>;

function goalFor(question: QuestionLike): string {
  const stem = question.stem;
  if (question.topicId === 'reading' || stem.includes('בקטע') || stem.includes('בסיפור') || stem.includes('הקטע')) {
    return 'מחפשים בקטע את ההוכחה המדויקת לתשובה.';
  }
  if (question.topicId === 'series' || stem.includes('סדרה') || stem.includes('בסדר')) {
    return 'מחפשים את הכלל שלפיו המספרים משתנים מצעד לצעד.';
  }
  if (question.topicId === 'figures') {
    return 'מחפשים מה משתנה בכל צעד: צורה, צבע, גודל, כיוון או כמות.';
  }
  if (question.topicId === 'verbal') {
    if (stem.includes('יוצאת דופן')) return 'מחפשים את המילה שאינה שייכת לקבוצה של האחרות.';
    if (stem.includes('נרדפת')) return 'מחפשים מילה שמשמעותה דומה למילה הנתונה.';
    if (stem.includes('הפוכה')) return 'מחפשים מילה שמשמעותה מנוגדת למילה הנתונה.';
    return 'מחפשים את הקשר בין המילים ומוצאים זוג המקיים בדיוק את אותו קשר.';
  }
  if (question.topicId === 'sentences') {
    return 'מחפשים את המילה שמשלימה את המשפט ומתאימה לרמזים שבו.';
  }
  if (question.topicId === 'logic') {
    return 'מחפשים את המסקנה שנובעת בוודאות מן הנתונים.';
  }
  return 'מחפשים את התוצאה החשבונית הנכונה של השאלה.';
}

function discoveryStep(question: QuestionLike): string | null {
  const stem = question.stem;
  if (question.topicId === 'series') {
    const nums = numbersIn(stem);
    if (nums.length >= 3) {
      const diffs: number[] = [];
      for (let i = 1; i < nums.length; i += 1) diffs.push(nums[i] - nums[i - 1]);
      const allSame = diffs.every((d) => d === diffs[0]);
      if (allSame && diffs[0] !== 0) {
        return `מסתכלים על ההפרש בין כל שני מספרים סמוכים: ${diffs.join(', ')}. ההפרש קבוע, ולכן החוק ברור.`;
      }
    }
    return 'משווים כל איבר לקודם לו ומחפשים מה השתנה בכל צעד.';
  }
  if (question.topicId === 'figures') {
    return 'משווים צורה לצורה ובודקים מה מתחלף: צבע או מילוי, גודל, כיוון, מספר צלעות או מיקום הנקודה.';
  }
  if (question.topicId === 'reading') {
    return 'קוראים שוב רק את המשפטים הרלוונטיים בקטע ומחפשים בהם את הראיה המפורשת.';
  }
  if (
    question.topicId === 'verbal' &&
    (stem.includes(':') || stem.includes('אנלוגיה'))
  ) {
    return 'קודם מנסחים במילים את הקשר בין שתי המילים הראשונות, ורק אז בודקים את האפשרויות.';
  }
  if (question.topicId === 'arithmetic' || question.topicId === 'wordproblems') {
    return 'כותבים את התרגיל מן הנתונים שבשאלה ומחשבים לאט, שלב אחר שלב.';
  }
  if (question.topicId === 'sentences') {
    return 'מחפשים במשפט מילות קישור ורמזים שמורים לאיזו מילה מתאימה.';
  }
  return null;
}

function pickWrongIndex(question: QuestionLike): number {
  const correctText = correctOptionText(question);
  const wrongs = question.options
    .map((option, index) => ({ option, index }))
    .filter(({ index }) => index !== question.correctIndex);
  if (isNumericText(correctText)) {
    const correctValue = Number.parseFloat(correctText ?? '');
    const numericWrongs = wrongs.filter(({ option }) => isNumericText(option.text));
    if (numericWrongs.length > 0) {
      numericWrongs.sort((a, b) => {
        const da = Math.abs(Number.parseFloat(a.option.text ?? '') - correctValue);
        const db = Math.abs(Number.parseFloat(b.option.text ?? '') - correctValue);
        return da - db;
      });
      return numericWrongs[0].index;
    }
  }
  return wrongs[0]?.index ?? question.correctIndex;
}

/**
 * Builds the 4-part pedagogical explanation for a question:
 * goal, step-by-step reasoning, why distractors fail, conclusion.
 * The reasoning reuses the question's own explanation sentences so the
 * arithmetic/relations stay exactly as generated.
 */
export function buildStructuredExplanation(question: QuestionLike): StructuredExplanation {
  const goal = goalFor(question);
  const sentences = splitSentences(question.explanation);
  const steps: string[] = [];
  const discovery = discoveryStep(question);
  if (discovery && !sentences.some((s) => s.startsWith(discovery.slice(0, 20)))) {
    steps.push(discovery);
  }
  for (const sentence of sentences) {
    if (steps.length >= 3) {
      steps[steps.length - 1] = `${steps[steps.length - 1]} ${sentence}`;
    } else {
      steps.push(sentence);
    }
  }
  const correctText = correctOptionText(question);
  if (correctText && question.topicId === 'series') {
    steps.push(`מחילים את הכלל על המקום החסר ומקבלים ${correctText}.`);
  }

  const wrongIndex = pickWrongIndex(question);
  const correctLetter = OPTION_LETTERS[question.correctIndex];
  // §53.2: every wrong option is named by letter and value, in the
  // pattern "[letter] ([value]) לא מתאימה, כי [reason]". Figure
  // options have no text value, so they keep one generic sentence.
  let eliminate: string;
  const hasFigureOptions =
    Boolean(question.figure) || question.options.some((o) => o.figure);
  if (hasFigureOptions) {
    eliminate = `אפשר לפסול צורות אחרות כי הן אינן ממשיכות את החוקיות שמופיעה בכל הצעדים, כמו שמופיע בהסבר.`;
  } else {
    const wrongSentences: string[] = [];
    question.options.forEach((option, index) => {
      if (index === question.correctIndex || !option.text) return;
      const letter = OPTION_LETTERS[index];
      if (isNumericText(correctText) && isNumericText(option.text)) {
        wrongSentences.push(
          `${letter} (${option.text}) לא מתאימה, כי החישוב הנכון נותן ${correctText}.`,
        );
      } else if (correctText) {
        wrongSentences.push(
          `${letter} (${option.text}) לא מתאימה, כי היא אינה מקיימת את הכלל שבו השתמשנו.`,
        );
      } else {
        wrongSentences.push(
          `${letter} (${option.text}) לא מתאימה, כי התשובה הנכונה היא ${correctLetter}.`,
        );
      }
    });
    eliminate =
      wrongSentences.length > 0
        ? wrongSentences.join(' ')
        : 'אפשר לפסול את האפשרויות האחרות כי הן אינן מקיימות את הכלל שבו השתמשנו.';
  }

  // §53.2: "התשובה הנכונה היא [letter]: [value]" — letter and value
  // come from the key and the options list themselves.
  const conclusion = correctText
    ? `התשובה הנכונה היא ${correctLetter}: ${correctText}.`
    : `התשובה הנכונה היא ${correctLetter}.`;

  return { goal, steps: steps.slice(0, 4), eliminate, conclusion, wrongIndex };
}

const NARRATION_LETTERS = ['א׳', 'ב׳', 'ג׳', 'ד׳'] as const;

/** Rewrites math symbols as spoken Hebrew words for natural TTS pauses. */
export function readableMathText(text: string): string {
  return text
    .replace(/÷/g, ' חלקי ')
    .replace(/×/g, ' כפול ')
    .replace(/−|–/g, ' פחות ')
    .replace(/\+/g, ' ועוד ')
    .replace(/=/g, ' שווה ')
    .replace(/□/g, ' המספר החסר ')
    .replace(/△/g, ' המספר השני ')
    .replace(/⊕/g, ' פעולה ')
    .replace(/π/g, ' פאי ')
    .replace(/²/g, ' בריבוע ')
    .replace(/³/g, ' בחזקת שלוש ')
    .replace(/√/g, ' שורש של ')
    .replace(/%/g, ' אחוז ')
    .replace(/(\d)\/(\d)/g, '$1 חלקי $2')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Full question narration: stem first, then every option labelled
 * "תשובה א׳:" etc. Never indicates which option is correct.
 */
export function buildQuestionNarrationText(question: QuestionLike): string {
  const parts = [readableMathText(question.stem)];
  question.options.forEach((option, index) => {
    const label = `תשובה ${NARRATION_LETTERS[index] ?? index + 1}:`;
    parts.push(option.text ? `${label} ${readableMathText(option.text)}` : `${label} ציור`);
  });
  return parts.join('. ');
}

export function buildPassageNarrationText(title: string, text: string): string {
  return `קטע קריאה: ${readableMathText(title)}. ${readableMathText(text)}`;
}

const NET_OPPOSITE_BY_INDEX: [number, number][] = [
  [7, 1],
  [4, 10],
  [6, 8],
];

const SHAPE_ARTICLES: Record<string, string> = {
  circle: 'העיגול',
  square: 'הריבוע',
  triangle: 'המשולש',
  star: 'הכוכב',
  pentagon: 'המחומש',
  diamond: 'המעוין',
  hexagon: 'המשושה',
};

/** Walkthrough steps for the animated explanation player of one question. */
export function buildWalkthroughSteps(question: Question): WalkthroughStep[] {
  const structured = buildStructuredExplanation(question);

  const isPaperFold = question.stem.includes('מקופל');
  const foldDot = question.figure?.cells[0]?.shapes.find((s) => s.kind === 'circle');
  const foldDx = foldDot?.dx ?? 0.24;
  const foldDy = foldDot?.dy ?? -0.24;

  const isNet = question.stem.includes('רשת הקובייה') && Boolean(question.figure);
  let netHighlights: Record<number, string> | undefined;
  if (isNet && question.figure) {
    const askedEntry = Object.entries(SHAPE_ARTICLES).find(([, article]) =>
      question.stem.includes(article),
    );
    if (askedEntry) {
      const askedIndex = question.figure.cells.findIndex(
        (cell) => cell.shapes[0]?.kind === askedEntry[0],
      );
      const pair = NET_OPPOSITE_BY_INDEX.find(
        ([a, b]) => a === askedIndex || b === askedIndex,
      );
      if (askedIndex >= 0 && pair) {
        const oppositeIndex = pair[0] === askedIndex ? pair[1] : pair[0];
        netHighlights = {
          [askedIndex]: '#ffd166',
          [oppositeIndex]: '#8be08b',
        };
      }
    }
  }

  const isRotation =
    Boolean(question.figure) &&
    (question.stem.includes('סיבוב') || question.stem.includes('שיקוף'));

  const visualForStep = (stepIndex: number): WalkthroughStep['visualState'] => {
    if (isPaperFold) {
      return {
        kind: 'paperFold',
        dx: foldDx,
        dy: foldDy,
        phase: stepIndex === 0 ? 'folded' : stepIndex === 1 ? 'unfoldH' : 'unfolded',
      };
    }
    if (isNet && netHighlights && question.figure) {
      return { kind: 'netHighlight', figure: question.figure, highlights: netHighlights };
    }
    if (isRotation && question.figure) {
      return {
        kind: 'rotationArc',
        figure: question.figure,
        label: question.stem.includes('שיקוף')
          ? 'שיקוף במראה אנכית'
          : '90° עם כיוון השעון',
      };
    }
    const percentMatch = question.stem.match(/(\d+(?:\.\d+)?)%/);
    if (percentMatch) {
      const pct = Number(percentMatch[1]);
      return {
        kind: 'bars',
        bars: [
          {
            label: 'השלם',
            segments: 10,
            filled: Math.min(10, Math.max(0, Math.round(pct / 10))),
          },
        ],
      };
    }
    const ratioMatch = question.stem.match(/(\d+)\s*:\s*(\d+)/);
    if (question.stem.includes('יחס') && ratioMatch) {
      const a = Math.min(12, Number(ratioMatch[1]));
      const b = Math.min(12, Number(ratioMatch[2]));
      return {
        kind: 'bars',
        bars: [
          { label: 'חלק א׳', segments: a, filled: a },
          { label: 'חלק ב׳', segments: b, filled: b },
        ],
      };
    }
    if (question.stem.includes('בריכה')) {
      const nums = question.stem.match(/\d+/g)?.map(Number) ?? [];
      if (nums.length >= 2) {
        return {
          kind: 'bars',
          bars: [
            { label: 'ברז א׳', segments: Math.min(12, nums[0]), filled: 1 },
            { label: 'ברז ב׳', segments: Math.min(12, nums[1]), filled: 1 },
          ],
        };
      }
    }
    return question.figure
      ? { kind: 'figure', figure: question.figure }
      : { kind: 'text', lines: [question.stem] };
  };

  const steps: WalkthroughStep[] = [
    {
      stepNumber: 1,
      captionHe: structured.goal,
      visualState: visualForStep(0),
    },
  ];
  structured.steps.forEach((stepText) => {
    steps.push({
      stepNumber: steps.length + 1,
      captionHe: stepText,
      visualState: visualForStep(steps.length),
    });
  });
  steps.push({
    stepNumber: steps.length + 1,
    captionHe: structured.eliminate,
    visualState: { kind: 'options', question, wrongIndex: structured.wrongIndex },
  });
  steps.push({
    stepNumber: steps.length + 1,
    captionHe: structured.conclusion,
    visualState: { kind: 'options', question, highlightCorrect: true },
  });
  return steps;
}
