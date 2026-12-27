import type { Difficulty, FigureCell, FigureSpec, Option, Shape, ShapeKind } from '../types';
import type { TopicId } from '../config/exam';
import { cell, figure, matrixFigure, qCell, shape, shapeFigure } from './figures';
import { ENGLISH_BANK } from './englishBank';
import type { Rng } from './rng';

export interface RawQuestion {
  topicId: TopicId;
  difficulty: Difficulty;
  stem: string;
  options: Option[];
  correctIndex: number;
  explanation: string;
  figure?: FigureSpec;
  passageId?: string;
  /** Relation label for audit-checked verbal/sentence families. */
  relationLabel?: string;
  /** §48 labeled common-mistake distractor (index into options), when present. */
  mistakeDistractorIndex?: number;
  /** §48 human-readable label of that mistake, named by the explanation. */
  mistakeLabel?: string;
}

/**
 * §48 two-operation arithmetic for ages 12–14 exams (and every exam
 * arithmetic slot in the §48 repair pass): always at least two
 * operations with a rule to apply, exact integer results, and one
 * labeled common-mistake distractor named in the explanation.
 * Families: order-of-operations with a negative result, brackets,
 * percent-of-then-add, fraction-of-then-add.
 */
export function generateTwoStepArithmetic(rng: Rng, difficulty: Difficulty): RawQuestion {
  const family = rng.int(0, 3);
  const num = (n: number) => String(n);
  let stem = '';
  let correct = 0;
  let mistakeValue = 0;
  let mistakeLabel = '';
  let explanation = '';
  let others: number[] = [];

  if (family === 0) {
    // a − b × c with a < b×c → negative result; mistake = ignored order.
    const c = rng.int(3, difficulty === 3 ? 12 : 9);
    const b = rng.int(3, difficulty === 3 ? 15 : 10);
    const a = rng.int(2, Math.max(3, b * c - 5));
    correct = a - b * c;
    mistakeValue = (a - b) * c; // left-to-right mistake
    mistakeLabel = 'טעות בסדר הפעולות';
    stem = `כמה זה ${num(a)} − ${num(b)} × ${num(c)}?`;
    explanation = `קודם מכפילים: ${num(b)} × ${num(c)} = ${num(b * c)}. אחר כך מחסרים: ${num(a)} − ${num(b * c)} = ${num(correct)}.`;
    others = [correct + 1, correct - 1, -correct];
  } else if (family === 1) {
    // (a + b) × c and a + b × c forms with a brackets mistake.
    const a = rng.int(11, difficulty === 3 ? 60 : 40);
    const b = rng.int(11, difficulty === 3 ? 60 : 40);
    const c = rng.int(2, difficulty === 3 ? 12 : 9);
    if (rng.chance(0.5)) {
      correct = (a + b) * c;
      mistakeValue = a + b * c; // forgot the brackets
      mistakeLabel = 'שכחתם את הסוגריים';
      stem = `כמה זה (${num(a)} + ${num(b)}) × ${num(c)}?`;
      explanation = `קודם מחשבים את הסוגריים: ${num(a)} + ${num(b)} = ${num(a + b)}. אחר כך כופלים: ${num(a + b)} × ${num(c)} = ${num(correct)}.`;
    } else {
      correct = a + b * c;
      mistakeValue = (a + b) * c; // added before multiplying
      mistakeLabel = 'חיברתם לפני הכפל';
      stem = `כמה זה ${num(a)} + ${num(b)} × ${num(c)}?`;
      explanation = `קודם מכפילים: ${num(b)} × ${num(c)} = ${num(b * c)}. אחר כך מוסיפים: ${num(a)} + ${num(b * c)} = ${num(correct)}.`;
    }
    others = [correct + c, correct - c, correct + 10];
  } else if (family === 2) {
    // Percent of a number, then add/subtract three numbers (3+ numbers,
    // tie-break distractor from a one-step shortcut).
    const base = rng.int(40, difficulty === 3 ? 400 : 200);
    const pct = rng.pick([10, 20, 25, 40, 50, 60, 75, 80]);
    const add = rng.int(5, 60);
    const part = (base * pct) / 100;
    if (!Number.isInteger(part)) return generateTwoStepArithmetic(rng, difficulty);
    const subtract = rng.chance(0.5);
    correct = subtract ? part - add : part + add;
    mistakeValue = subtract ? base - add : base + add; // used the whole base
    mistakeLabel = 'לקחתם את המספר כולו במקום האחוז';
    stem = `כמה זה ${num(pct)}% מ־${num(base)} ${subtract ? 'פחות' : 'ועוד'} ${num(add)}?`;
    explanation = subtract
      ? `קודם מחשבים אחוז: ${num(pct)}% מ־${num(base)} הוא ${num(part)}. אחר כך מחסרים: ${num(part)} − ${num(add)} = ${num(correct)}.`
      : `קודם מחשבים אחוז: ${num(pct)}% מ־${num(base)} הוא ${num(part)}. אחר כך מוסיפים: ${num(part)} + ${num(add)} = ${num(correct)}.`;
    others = [correct + 1, correct - 1, correct + 10];
  } else {
    // Fraction of a number, then add/subtract.
    const denom = rng.pick([2, 3, 4, 5, 6, 8]);
    const numer = rng.int(1, denom - 1);
    const base = denom * rng.int(3, difficulty === 3 ? 30 : 18);
    const part = (base * numer) / denom;
    const add = rng.int(3, 40);
    const subtract = rng.chance(0.5);
    correct = subtract ? part - add : part + add;
    mistakeValue = subtract ? base - add : base + add;
    mistakeLabel = 'לקחתם את המספר כולו במקום השבר';
    stem = `כמה זה ${num(numer)}/${num(denom)} מ־${num(base)} ${subtract ? 'פחות' : 'ועוד'} ${num(add)}?`;
    explanation = subtract
      ? `קודם מחשבים שבר: ${num(numer)}/${num(denom)} מ־${num(base)} הוא ${num(part)}. אחר כך מחסרים: ${num(part)} − ${num(add)} = ${num(correct)}.`
      : `קודם מחשבים שבר: ${num(numer)}/${num(denom)} מ־${num(base)} הוא ${num(part)}. אחר כך מוסיפים: ${num(part)} + ${num(add)} = ${num(correct)}.`;
    others = [correct + 1, correct - 1, correct + 10];
  }

  const distractorPool = [mistakeValue, ...others].filter(
    (v, i, arr) => v !== correct && arr.indexOf(v) === i,
  );
  let pad = 1;
  while (distractorPool.length < 3) {
    const candidate = correct + pad * 7;
    if (!distractorPool.includes(candidate)) distractorPool.push(candidate);
    pad += 1;
  }
  const all = [correct, ...distractorPool.slice(0, 3)];
  const shuffled = rng.shuffle(all);
  const correctIndex = shuffled.indexOf(correct);
  const mistakeDistractorIndex = shuffled.indexOf(mistakeValue);
  explanation += ` האפשרות ${['א', 'ב', 'ג', 'ד'][mistakeDistractorIndex]} היא ${mistakeLabel}.`;
  return {
    topicId: 'arithmetic',
    difficulty,
    stem,
    options: shuffled.map((text) => ({ text: num(text) })),
    correctIndex,
    explanation,
    mistakeDistractorIndex: mistakeDistractorIndex >= 0 ? mistakeDistractorIndex : undefined,
    mistakeLabel: mistakeDistractorIndex >= 0 ? mistakeLabel : undefined,
  };
}

// ---------------------------------------------------------------- helpers

function makeTextOptions(
  rng: Rng,
  correct: string,
  distractors: string[],
): { options: Option[]; correctIndex: number } {
  const chosen: string[] = [];
  for (const d of distractors) {
    if (d !== correct && !chosen.includes(d)) chosen.push(d);
    if (chosen.length === 3) break;
  }
  let pad = 1;
  while (chosen.length < 3) {
    // Fallback only used if a caller passes too few distractors.
    const candidate = /^\d+$/.test(correct)
      ? String(Number(correct) + pad)
      : ['אחרת', 'נוספת', 'שונה'][pad - 1] ?? `נוספת ${pad}`;
    if (candidate !== correct && !chosen.includes(candidate)) chosen.push(candidate);
    pad += 1;
  }
  const all = [correct, ...chosen];
  const shuffled = rng.shuffle(all);
  return {
    options: shuffled.map((text) => ({ text })),
    correctIndex: shuffled.indexOf(correct),
  };
}

function makeFigureOptions(
  rng: Rng,
  correct: FigureSpec,
  wrong: FigureSpec[],
): { options: Option[]; correctIndex: number } {
  const items = [correct, ...wrong.slice(0, 3)];
  const order = rng.shuffle(items.map((_, i) => i));
  const options = order.map((i) => ({ figure: items[i] }));
  return { options, correctIndex: order.indexOf(0) };
}

function distinctNumbers(
  _rng: Rng,
  correct: number,
  makeCandidate: () => number,
): number[] {
  const used = new Set<number>([correct]);
  const out: number[] = [];
  let guard = 0;
  while (out.length < 3 && guard < 400) {
    guard += 1;
    const candidate = makeCandidate();
    if (!Number.isFinite(candidate) || candidate < 0 || used.has(candidate)) continue;
    used.add(candidate);
    out.push(candidate);
  }
  let n = correct + 1;
  while (out.length < 3) {
    if (!used.has(n)) {
      used.add(n);
      out.push(n);
    }
    n += 1;
  }
  return out;
}

function makeNumberOptions(
  rng: Rng,
  correct: number,
  distractors: number[],
): { options: Option[]; correctIndex: number } {
  const pool: number[] = [];
  for (const value of distractors) {
    if (value !== correct && Number.isFinite(value) && value >= 0 && !pool.includes(value)) {
      pool.push(value);
    }
  }
  for (const value of nearNumbers(rng, correct, 5)) {
    if (pool.length >= 3) break;
    if (!pool.includes(value)) pool.push(value);
  }
  return makeTextOptions(
    rng,
    String(correct),
    pool.map((n) => String(n)),
  );
}

function nearNumbers(rng: Rng, correct: number, magnitude = 10): number[] {
  const steps = [1, 2, 3, 4, 5, 10, magnitude].filter((n) => n > 0);
  return distinctNumbers(rng, correct, () => {
    const step = rng.pick(steps);
    const sign = rng.chance(0.5) ? 1 : -1;
    const extra = rng.chance(0.12) ? 10 : 1;
    return correct + sign * step * extra;
  });
}

// ---------------------------------------------------------------- arithmetic

type Built = { stem: string; correct: number; distractors: number[]; explanation: string };

function buildArithmetic(rng: Rng, difficulty: Difficulty): Built {
  const kinds: string[] = ['add', 'sub', 'mul', 'div', 'missing', 'expr'];
  if (difficulty >= 2) kinds.push('brackets', 'half', 'divisibility', 'compare');
  if (difficulty === 3) kinds.push('brackets', 'twostep', 'divisibility', 'compare');
  const kind = rng.pick(kinds);

  switch (kind) {
    case 'add': {
      const max = difficulty === 1 ? 200 : difficulty === 2 ? 1000 : 10000;
      const a = rng.int(25, max);
      const b = rng.int(25, max);
      return {
        stem: `כמה זה ${a} + ${b}?`,
        correct: a + b,
        distractors: [a + b + 1, a + b - 1, a + b + 10, b - a > 0 ? b - a : a + b + 2],
        explanation: `סכום שני המספרים הוא ${a + b}.`,
      };
    }
    case 'sub': {
      const max = difficulty === 1 ? 200 : difficulty === 2 ? 1000 : 10000;
      const a = rng.int(60, max);
      const b = rng.int(15, a - 1);
      return {
        stem: `כמה זה ${a} − ${b}?`,
        correct: a - b,
        distractors: [a - b + 1, a - b - 1, a + b, a - b + 10],
        explanation: `כשמחסירים ${b} מ־${a} מקבלים ${a - b}.`,
      };
    }
    case 'mul': {
      const a =
        difficulty === 1 ? rng.int(6, 19) : difficulty === 2 ? rng.int(12, 49) : rng.int(23, 99);
      const b =
        difficulty === 1 ? rng.int(3, 9) : difficulty === 2 ? rng.int(3, 9) : rng.int(11, 19);
      return {
        stem: `כמה זה ${a} × ${b}?`,
        correct: a * b,
        distractors: [a * b + a, a * b - b > 0 ? a * b - b : a * b + 1, a + b, a * b + 1],
        explanation: `${a} פעמים ${b} שווה ${a * b}.`,
      };
    }
    case 'div': {
      const b = difficulty === 1 ? rng.int(6, 12) : difficulty === 2 ? rng.int(6, 15) : rng.int(11, 19);
      const q = difficulty === 1 ? rng.int(6, 15) : difficulty === 2 ? rng.int(12, 19) : rng.int(13, 29);
      const a = b * q;
      return {
        stem: `כמה זה ${a} ÷ ${b}?`,
        correct: q,
        distractors: [q + 1, q - 1 > 0 ? q - 1 : q + 2, q + 2, a - b],
        explanation: `${b} כפול ${q} שווה ${a}, ולכן התוצאה היא ${q}.`,
      };
    }
    case 'missing': {
      const max = difficulty === 1 ? 200 : difficulty === 2 ? 900 : 5000;
      const a = rng.int(25, max);
      const b = rng.int(25, max);
      const total = a + b;
      return {
        stem: `מהו המספר החסר? ${a} + □ = ${total}`,
        correct: b,
        distractors: [b + 1, b - 1 > 0 ? b - 1 : b + 2, total, a],
        explanation: `${total} פחות ${a} שווה ${b}.`,
      };
    }
    case 'brackets': {
      const a = difficulty === 1 ? rng.int(6, 25) : difficulty === 2 ? rng.int(12, 45) : rng.int(15, 60);
      const b = difficulty === 1 ? rng.int(6, 25) : difficulty === 2 ? rng.int(12, 45) : rng.int(15, 60);
      const c = difficulty === 1 ? rng.int(3, 9) : rng.int(4, 12);
      if (rng.chance(0.5)) {
        return {
          stem: `כמה זה (${a} + ${b}) × ${c}?`,
          correct: (a + b) * c,
          distractors: [a + b * c, (a + b) * c + c, (a + b) * c - c, a * b + c],
          explanation: `קודם מחשבים את הסוגריים: ${a} + ${b} = ${a + b}, ואז כופלים ב־${c} ומקבלים ${(a + b) * c}.`,
        };
      }
      return {
        stem: `כמה זה ${a} + ${b} × ${c}?`,
        correct: a + b * c,
        distractors: [(a + b) * c, a + b * c + 1, a + b + c, a * b + c],
        explanation: `קודם כופלים: ${b} × ${c} = ${b * c}, ואז מוסיפים ${a} ומקבלים ${a + b * c}.`,
      };
    }
    case 'half': {
      const base = rng.int(2, difficulty === 1 ? 10 : 30) * 2;
      const half = rng.chance(0.5);
      return {
        stem: `כמה זה ${half ? 'חצי' : 'רבע'} מ־${half ? base : base * 2}?`,
        correct: half ? base / 2 : (base * 2) / 4,
        distractors: half
          ? [base, base / 2 + 1, base / 2 - 1 > 0 ? base / 2 - 1 : base / 2 + 2, base * 2]
          : [base / 2, (base * 2) / 4 + 1, base, (base * 2) / 4 - 1],
        explanation: half
          ? `חצי מ־${base} הוא ${base / 2}, כי ${base} לחלק ל־2 שווה ${base / 2}.`
          : `רבע מ־${base * 2} הוא ${(base * 2) / 4}, כי ${base * 2} לחלק ל־4 שווה ${(base * 2) / 4}.`,
      };
    }
    case 'divisibility': {
      const d = difficulty === 1 ? rng.pick([2, 5, 10]) : rng.pick([2, 3, 4, 5, 6, 9, 10]);
      const correct = d * rng.int(2, 20);
      const wrongs: number[] = [];
      let guard = 0;
      while (wrongs.length < 3 && guard < 100) {
        guard += 1;
        const candidate = rng.int(3, 120);
        if (candidate !== correct && candidate % d !== 0 && !wrongs.includes(candidate)) {
          wrongs.push(candidate);
        }
      }
      return {
        stem: `איזה מהמספרים מתחלק ב־${d} בלי שארית?`,
        correct,
        distractors: wrongs,
        explanation: `${correct} מתחלק ב־${d}, כי ${correct} ÷ ${d} = ${correct / d}.`,
      };
    }
    case 'compare': {
      const target = rng.int(10, difficulty === 1 ? 30 : 100);
      const a = rng.int(1, target);
      const b = target - a;
      return {
        stem: `מהי התוצאה של ${a} + ${b}?`,
        correct: a + b,
        distractors: [a + b + 1, a + b - 1, a + b + 10, Math.max(1, a - b)],
        explanation: `${a} + ${b} = ${target}.`,
      };
    }
    case 'twostep': {
      const a = rng.int(2, 20);
      const b = rng.int(2, 10);
      const c = rng.int(1, 20);
      return {
        stem: `כמה זה ${a} × ${b} + ${c}?`,
        correct: a * b + c,
        distractors: [a * b, a * (b + c), a * b + c + 10, a * b + c - 1 > 0 ? a * b + c - 1 : a * b + c + 1],
        explanation: `${a} × ${b} = ${a * b}, ועוד ${c} נותן ${a * b + c}.`,
      };
    }
    case 'expr':
    default: {
      const a = rng.int(2, difficulty === 1 ? 9 : 15);
      const b = rng.int(2, difficulty === 1 ? 9 : 15);
      return {
        stem: `כמה זה ${a} × ${b} − ${a}?`,
        correct: a * b - a,
        distractors: [a * b, a * b + a, a * b - a + 1, a * b - b],
        explanation: `${a} × ${b} = ${a * b}, ופחות ${a} שווה ${a * b - a}.`,
      };
    }
  }
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function fmtTenths(tenths: number): string {
  const sign = tenths < 0 ? '-' : '';
  const abs = Math.abs(tenths);
  const whole = Math.floor(abs / 10);
  const frac = abs % 10;
  return frac === 0 ? `${sign}${whole}` : `${sign}${whole}.${frac}`;
}

function specialFraction(rng: Rng, difficulty: Difficulty): RawQuestion {
  const denom = rng.pick([6, 8, 10, 12, 15, 20]);
  const subtract = rng.chance(0.5);
  const a = rng.int(2, denom - 2);
  const b = subtract ? rng.int(1, a - 1) : rng.int(1, denom - 1 - a);
  const correctNum = subtract ? a - b : a + b;
  const correct = `${correctNum}/${denom}`;
  const wrongs = [correctNum + 1, correctNum - 1, correctNum + 2]
    .filter((n) => n > 0 && n !== correctNum)
    .map((n) => `${n}/${denom}`);
  // Pad with same-denominator fractions if needed (makeTextOptions also pads text).
  for (let n = 1; wrongs.length < 3 && n < denom; n += 1) {
    const candidate = `${n}/${denom}`;
    if (candidate !== correct && !wrongs.includes(candidate)) wrongs.push(candidate);
  }
  const opts = makeTextOptions(rng, correct, wrongs);
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `כמה זה ${a}/${denom} ${subtract ? '−' : '+'} ${b}/${denom}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: subtract
      ? `לשברים עם אותו מכנה מחסרים את המונים: ${a}/${denom} פחות ${b}/${denom} שווה ${correct}.`
      : `לשברים עם אותו מכנה מחברים את המונים: ${a}/${denom} ועוד ${b}/${denom} שווה ${correct}.`,
  };
}

function specialFractionOf(rng: Rng, difficulty: Difficulty): RawQuestion {
  const denom = rng.pick([2, 3, 4, 5, 6, 8, 10]);
  const coprimeNums = Array.from({ length: denom - 1 }, (_, i) => i + 1).filter(
    (n) => gcd(n, denom) === 1,
  );
  const num = rng.pick(coprimeNums.length > 0 ? coprimeNums : [1]);
  const k = rng.int(difficulty === 3 ? 7 : 4, difficulty === 1 ? 12 : 25);
  const total = denom * k;
  const correct = num * k;
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, 5));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `כמה הם ${num}/${denom} מ־${total}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `מחלקים את ${total} ל־${denom} חלקים שווים ומקבלים כל חלק ${k}, וכופלים ב־${num} ומקבלים ${correct}.`,
  };
}

function specialPercent(rng: Rng, difficulty: Difficulty): RawQuestion {
  const p = rng.pick(difficulty === 1 ? [10, 20, 25, 50] : [10, 15, 20, 25, 40, 50, 60, 75, 80]);
  const unit = 100 / gcd(p, 100);
  const total = unit * rng.int(2, difficulty === 3 ? 30 : 18);
  const correct = (total * p) / 100;
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, Math.max(2, Math.round(correct / 5))));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `כמה הם ${p}% מ־${total}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `${p}% מ־${total} הוא ${correct}, כי מחשבים ${total} כפול ${p} ואז מחלקים ב־100.`,
  };
}

function specialDecimal(rng: Rng, difficulty: Difficulty): RawQuestion {
  const subtract = rng.chance(0.5);
  const a = rng.int(25, difficulty === 3 ? 900 : 490);
  const b = subtract ? rng.int(11, a - 1) : rng.int(11, 490);
  const correctTenths = subtract ? a - b : a + b;
  const correct = fmtTenths(correctTenths);
  const wrongs = [correctTenths + 1, correctTenths - 1, correctTenths + 10]
    .filter((n) => n >= 0 && n !== correctTenths)
    .map(fmtTenths);
  const opts = makeTextOptions(rng, correct, wrongs);
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `כמה זה ${fmtTenths(a)} ${subtract ? '−' : '+'} ${fmtTenths(b)}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: subtract
      ? `מחסירים עשירית מעשירית: ${fmtTenths(a)} פחות ${fmtTenths(b)} שווה ${correct}.`
      : `מחברים עשירית לעשירית: ${fmtTenths(a)} ועוד ${fmtTenths(b)} שווה ${correct}.`,
  };
}

function specialAlgebra(rng: Rng, difficulty: Difficulty): RawQuestion {
  const mode = rng.int(0, difficulty === 1 ? 1 : 3);
  let stem: string;
  let correct: number;
  let explanation: string;
  if (mode === 0) {
    const a = rng.int(15, difficulty === 3 ? 900 : 300);
    correct = rng.int(12, difficulty === 3 ? 800 : 250);
    stem = `מהו המספר החסר? □ + ${a} = ${a + correct}`;
    explanation = `כדי למצוא את החסר מחסירים ${a} מהתוצאה ${a + correct} ומקבלים ${correct}.`;
  } else if (mode === 1) {
    const a = rng.int(3, 15);
    correct = rng.int(6, 25);
    stem = `מהו המספר החסר? ${a} × □ = ${a * correct}`;
    explanation = `מחלקים את ${a * correct} ב־${a} ומקבלים ${correct}.`;
  } else if (mode === 2) {
    const a = rng.int(3, 9);
    const b = rng.int(2, 25);
    correct = rng.int(4, 18);
    const total = a * correct + b;
    stem = `מהו המספר החסר? ${a} × □ + ${b} = ${total}`;
    explanation = `קודם מחסירים ${b} ומקבלים ${total - b}, ואז מחלקים ב־${a} ומקבלים ${correct}.`;
  } else {
    const a = rng.int(6, 40);
    const b = rng.int(3, 12);
    correct = rng.int(5, 30);
    const total = (correct + a) * b;
    stem = `מהו המספר החסר? (□ + ${a}) × ${b} = ${total}`;
    explanation = `מחלקים את ${total} ב־${b}, מקבלים ${correct + a}, ומחסירים ${a} כדי לקבל ${correct}.`;
  }
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, 5));
  return { topicId: 'arithmetic', difficulty, stem, options: opts.options, correctIndex: opts.correctIndex, explanation };
}

function specialAverage(rng: Rng, difficulty: Difficulty): RawQuestion {
  const count = difficulty === 1 ? 3 : rng.int(3, difficulty === 3 ? 5 : 4);
  const target = rng.int(12, difficulty === 3 ? 95 : 70);
  let numbers: number[] = [];
  for (let attempt = 0; attempt < 200; attempt += 1) {
    numbers = Array.from({ length: count - 1 }, () => rng.int(5, 120));
    const last = count * target - numbers.reduce((s, n) => s + n, 0);
    if (last >= 2 && last <= 160) {
      numbers.push(last);
      break;
    }
    numbers = [];
  }
  if (numbers.length === 0) {
    numbers = Array.from({ length: count }, () => target);
  }
  const opts = makeNumberOptions(rng, target, nearNumbers(rng, target, 4));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `מהו הממוצע של המספרים? ${numbers.join(', ')}`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `מחברים את כל המספרים ומחלקים במספרם, ${count}, ומקבלים ${target}.`,
  };
}

function specialGeometry(rng: Rng, difficulty: Difficulty): RawQuestion {
  const shapeKind = rng.pick(['rect-perimeter', 'rect-area', 'square-area', 'triangle-area'] as const);
  let stem: string;
  let correct: number;
  let explanation: string;
  if (shapeKind === 'rect-perimeter') {
    const l = rng.int(8, difficulty === 3 ? 60 : 35);
    const w = rng.int(4, difficulty === 3 ? 45 : 28);
    correct = 2 * (l + w);
    stem = `אורך מלבן ${l} ס״מ ורוחבו ${w} ס״מ. מה היקף המלבן?`;
    explanation = `מחברים את האורך והרוחב, ${l} + ${w} = ${l + w}, וכופלים ב־2 ומקבלים ${correct} ס״מ.`;
  } else if (shapeKind === 'rect-area') {
    const l = rng.int(6, difficulty === 3 ? 45 : 28);
    const w = rng.int(4, difficulty === 3 ? 36 : 22);
    correct = l * w;
    stem = `אורך מגרש מלבני ${l} מטרים ורוחבו ${w} מטרים. מה שטח המגרש?`;
    explanation = `שטח מלבן הוא אורך כפול רוחב: ${l} × ${w} = ${correct} מטרים רבועים.`;
  } else if (shapeKind === 'square-area') {
    const s = rng.int(6, difficulty === 3 ? 30 : 20);
    correct = s * s;
    stem = `צלע ריבוע היא ${s} ס״מ. מה שטח הריבוע?`;
    explanation = `שטח ריבוע הוא צלע כפול צלע: ${s} × ${s} = ${correct} סנטימטרים רבועים.`;
  } else {
    const base = rng.int(6, 30) * 2;
    const height = rng.int(4, 25);
    correct = (base * height) / 2;
    stem = `בסיס משולש הוא ${base} ס״מ וגובהו ${height} ס״מ. מה שטח המשולש?`;
    explanation = `שטח משולש הוא בסיס כפול גובה חלקי 2: ${base} × ${height} ÷ 2 = ${correct}.`;
  }
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, Math.max(2, Math.round(correct / 6))));
  return { topicId: 'arithmetic', difficulty, stem, options: opts.options, correctIndex: opts.correctIndex, explanation };
}

function specialPower(rng: Rng, difficulty: Difficulty): RawQuestion {
  const useCube = difficulty === 3 && rng.chance(0.4);
  const base = useCube ? rng.int(2, 6) : rng.int(3, 15);
  const correct = useCube ? base * base * base : base * base;
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, Math.max(2, Math.round(correct / 5))));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: useCube ? `כמה זה ${base}³?` : `כמה זה ${base}²?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: useCube
      ? `${base}³ הוא ${base} × ${base} × ${base} = ${correct}.`
      : `${base}² הוא ${base} × ${base} = ${correct}.`,
  };
}

function specialPercentCompare(rng: Rng, difficulty: Difficulty): RawQuestion {
  const threshold = rng.pick([30, 40, 50, 60, 70]);
  const correct = threshold + rng.int(10, 35);
  const wrongs: number[] = [];
  let guard = 0;
  while (wrongs.length < 3 && guard < 100) {
    guard += 1;
    const candidate = threshold - rng.int(5, 25);
    if (candidate > 0 && candidate !== correct && !wrongs.includes(candidate)) wrongs.push(candidate);
  }
  const opts = makeTextOptions(rng, `${correct}%`, wrongs.map((n) => `${n}%`));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `איזו מהתוצאות גדולה יותר מ־${threshold}%?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `${correct}% הוא היחיד שגדול מ־${threshold}%.`,
  };
}

function specialDefinedOp(rng: Rng, difficulty: Difficulty): RawQuestion {
  const a = rng.int(2, difficulty === 3 ? 12 : 9);
  const b = rng.int(2, difficulty === 3 ? 11 : 9);
  const mode = rng.int(0, 3);
  let formula: string;
  let correct: number;
  let explanation: string;
  if (mode === 0) {
    formula = '□ + △²';
    correct = a + b * b;
    explanation = `מציבים את המספרים: ${a} + ${b}² = ${a} + ${b * b} = ${correct}.`;
  } else if (mode === 1) {
    formula = '2 × □ + △';
    correct = 2 * a + b;
    explanation = `מציבים את המספרים: 2 × ${a} + ${b} = ${2 * a} + ${b} = ${correct}.`;
  } else if (mode === 2) {
    formula = '□ × △ + □';
    correct = a * b + a;
    explanation = `מציבים את המספרים: ${a} × ${b} + ${a} = ${a * b} + ${a} = ${correct}.`;
  } else {
    formula = '□² + △';
    correct = a * a + b;
    explanation = `מציבים את המספרים: ${a}² + ${b} = ${a * a} + ${b} = ${correct}.`;
  }
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, Math.max(2, Math.round(correct / 4))));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `הגדרנו פעולה חדשה: □⊕△ = ${formula}. מהו הערך של ${a}⊕${b}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation,
  };
}

function specialPercentReverse(rng: Rng, difficulty: Difficulty): RawQuestion {
  const increase = rng.chance(0.5);
  const p = rng.pick(difficulty === 1 ? [10, 20, 50] : [10, 20, 25, 50]);
  const factor = increase ? 100 + p : 100 - p;
  const unit = 100 / gcd(factor, 100);
  const original = unit * rng.int(2, difficulty === 3 ? 24 : 16);
  const changed = (original * factor) / 100;
  const opts = makeNumberOptions(rng, original, nearNumbers(rng, original, Math.max(2, Math.round(original / 6))));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: increase
      ? `מחיר חולצה עלה ב־${p}%. המחיר החדש הוא ${changed} שקלים. מה היה המחיר המקורי?`
      : `מחיר חולצה ירד ב־${p}%. המחיר החדש הוא ${changed} שקלים. מה היה המחיר המקורי?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: increase
      ? `${changed} שקלים הם ${100 + p}% מן המחיר המקורי, ולכן המחיר המקורי הוא ${original} שקלים.`
      : `${changed} שקלים הם ${100 - p}% מן המחיר המקורי, ולכן המחיר המקורי הוא ${original} שקלים.`,
  };
}

function specialPercentChange(rng: Rng, difficulty: Difficulty): RawQuestion {
  const cases: { firstText: string; secondText: string; correct: string; explanation: string }[] = [
    {
      firstText: 'ירד ב־20%',
      secondText: 'עלה ב־25%',
      correct: 'נשאר זהה למקורי',
      explanation: 'ירידה של 20% משאירה 80% מן המחיר, ועלייה של 25% על התוצאה מחזירה אותו למקור בדיוק.',
    },
    {
      firstText: 'ירד ב־50%',
      secondText: 'עלה ב־100%',
      correct: 'נשאר זהה למקורי',
      explanation: 'חצי מן המחיר כפול 2 חוזר למחיר המקורי בדיוק.',
    },
    {
      firstText: 'עלה ב־20%',
      secondText: 'ירד ב־20%',
      correct: 'ירד ב־4%',
      explanation: 'עלייה של 20% היא כפל ב־1.2, וירידה של 20% היא כפל ב־0.8. המכפלה היא 0.96, כלומר ירידה של 4% מן המקורי.',
    },
    {
      firstText: 'עלה ב־25%',
      secondText: 'ירד ב־20%',
      correct: 'נשאר זהה למקורי',
      explanation: 'עלייה של 25% היא כפל ב־1.25, וירידה של 20% היא כפל ב־0.8, ומכפלת הגורמים היא 1.',
    },
  ];
  const picked = rng.pick(cases);
  const opts = makeTextOptions(rng, picked.correct, [
    'נשאר זהה למקורי',
    'ירד ב־4%',
    'עלה ב־4%',
    'ירד ב־5%',
    'עלה ב־5%',
  ].filter((t) => t !== picked.correct));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `מחיר חולצה ${picked.firstText} ולאחר מכן ${picked.secondText}. מה קרה למחיר בסוף ביחס למחיר המקורי?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `${picked.explanation} לכן בסוף המחיר ${picked.correct}.`,
  };
}

function specialConsecutive(rng: Rng, difficulty: Difficulty): RawQuestion {
  const count = rng.pick([3, 4, 5]);
  const start = rng.int(3, difficulty === 3 ? 60 : 35);
  const numbers = Array.from({ length: count }, (_, i) => start + i);
  const sum = numbers.reduce((s, n) => s + n, 0);
  const askLargest = rng.chance(0.6);
  const correct = askLargest ? numbers[count - 1] : numbers[0];
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, 3));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `סכום ${count} מספרים עוקבים הוא ${sum}. מהו המספר ${askLargest ? 'הגדול' : 'הקטן'} מביניהם?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `המספרים העוקבים שסכומם ${sum} הם ${numbers.join(', ')}. לכן המספר ${askLargest ? 'הגדול' : 'הקטן'} הוא ${correct}.`,
  };
}

function specialSystemPair(rng: Rng, difficulty: Difficulty): RawQuestion {
  const first = rng.int(6, difficulty === 3 ? 40 : 28);
  const second = rng.int(2, first - 2);
  const sum = first + second;
  const diff = first - second;
  const correct = first * second;
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, Math.max(3, Math.round(correct / 5))));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `נתון: □ + △ = ${sum}, וגם □ − △ = ${diff}. מהו הערך של □ × △?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `מחיבור המשוואות מקבלים פעמיים המספר הראשון שווה ${sum + diff}, ולכן הראשון הוא ${first}. השני הוא ${second}, והמכפלה היא ${correct}.`,
  };
}

function specialTwoDigit(rng: Rng, difficulty: Difficulty): RawQuestion {
  let tens = rng.int(2, 9);
  let ones = rng.int(1, 9);
  if (ones === tens) ones = ones === 9 ? 8 : ones + 1;
  const number = tens * 10 + ones;
  const doubled = number * 2;
  const askTens = rng.chance(0.5);
  const correct = askTens ? tens : ones;
  const pool = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => d !== correct);
  const wrongs = rng.shuffle(pool).slice(0, 3).map(String);
  const opts = makeTextOptions(rng, String(correct), wrongs);
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `המספר הדו־ספרתי □△ כפול 2 שווה ${doubled}, וכל סימן מייצג ספרה אחרת. מהי ${askTens ? 'ספרת העשרות' : 'ספרת היחידות'} של המספר?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `המספר הוא ${number}, כי ${number} × 2 = ${doubled}. לכן ${askTens ? 'ספרת העשרות' : 'ספרת היחידות'} היא ${correct}.`,
  };
}

function specialProbability(rng: Rng, difficulty: Difficulty): RawQuestion {
  if (difficulty >= 2 && rng.chance(0.35)) {
    const diceEvents: { desc: string; correct: string; wrongs: string[]; explanation: string }[] = [
      {
        desc: 'מספר זוגי',
        correct: '1/2',
        wrongs: ['1/3', '1/6', '2/3'],
        explanation: 'בקובייה שלוש פאות זוגיות מתוך שש, ולכן ההסתברות היא 3/6, כלומר 1/2.',
      },
      {
        desc: 'מספר גדול מ־4',
        correct: '1/3',
        wrongs: ['1/2', '1/6', '2/3'],
        explanation: 'רק שתי פאות, 5 ו־6, גדולות מ־4, ולכן ההסתברות היא 2/6, כלומר 1/3.',
      },
      {
        desc: 'המספר 6',
        correct: '1/6',
        wrongs: ['1/3', '1/2', '5/6'],
        explanation: 'פאה אחת מתוך שש היא המספר 6, ולכן ההסתברות היא 1/6.',
      },
      {
        desc: 'מספר קטן מ־3',
        correct: '1/3',
        wrongs: ['1/2', '1/6', '5/6'],
        explanation: 'שתי פאות, 1 ו־2, קטנות מ־3, ולכן ההסתברות היא 2/6, כלומר 1/3.',
      },
    ];
    const picked = rng.pick(diceEvents);
    const opts = makeTextOptions(rng, picked.correct, picked.wrongs);
    return {
      topicId: 'arithmetic',
      difficulty,
      stem: `מטילים קובייה הוגנת אחת. מהי ההסתברות לקבל ${picked.desc}?`,
      options: opts.options,
      correctIndex: opts.correctIndex,
      explanation: picked.explanation,
    };
  }
  const red = rng.int(2, difficulty === 3 ? 9 : 7);
  const blue = rng.int(2, 8);
  const green = rng.int(2, 8);
  const total = red + blue + green;
  const g = gcd(red, total);
  const correct = `${red / g}/${total / g}`;
  const wrongs: string[] = [];
  let guard = 0;
  while (wrongs.length < 3 && guard < 120) {
    guard += 1;
    const num = rng.int(1, total - 1);
    const gg = gcd(num, total);
    const candidate = `${num / gg}/${total / gg}`;
    if (candidate !== correct && !wrongs.includes(candidate)) wrongs.push(candidate);
  }
  const opts = makeTextOptions(rng, correct, wrongs);
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `בכד ${red} כדורים אדומים, ${blue} כחולים ו־${green} ירוקים. מהי ההסתברות להוציא באקראי כדור אדום?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `יש ${red} כדורים אדומים מתוך ${total} כדורים בסך הכול, ולכן ההסתברות היא ${correct} לאחר צמצום השבר.`,
  };
}

function specialCircle(rng: Rng, difficulty: Difficulty): RawQuestion {
  const side = rng.pick([6, 8, 10, 12, 16, 20]);
  void difficulty;
  const radius = side / 2;
  const coeff = radius * radius;
  const correct = `${coeff} פאי`;
  const opts = makeTextOptions(rng, correct, [
    `${coeff * 2} פאי`,
    `${Math.max(1, Math.round(coeff / 2))} פאי`,
    `${coeff + side} פאי`,
  ]);
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: `שטח ריבוע הוא ${side * side} סמ״ר. מה שטח העיגול החסום בריבוע? (השאירו את פאי בתשובה)`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `צלע הריבוע היא גם קוטר העיגול, ולכן הרדיוס הוא ${radius}. שטח העיגול הוא פאי כפול ריבוע הרדיוס, כלומר ${correct}.`,
  };
}

/**
 * §31 variable equations. Difficulty 1: one unknown. Difficulty 2–3:
 * two unknowns — with a second condition the answer is unique (VALID),
 * with only one equation it is UNDERSPECIFIED (§31.5: kept in the bank,
 * hidden from children, listed in the repair queue — never deleted).
 */
/**
 * §31 variable equations — exported separately and used ONLY by the
 * age-mapped pools in content.ts. It must never join the shared
 * specials list in generateArithmetic: that would change the seeded
 * sequence (and ids) of the pre-existing bank.
 */
export function generateVariables(rng: Rng, difficulty: Difficulty): RawQuestion {
  if (difficulty === 1) {
    const v = rng.pick(['x', 'y']);
    const a = rng.int(2, 15);
    const correct = rng.int(3, 25);
    const stem = `מה הערך של ${v}? ${v} + ${a} = ${correct + a}`;
    const explanation = `מחסירים ${a} מהתוצאה ${correct + a} ומקבלים ${correct}.`;
    const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, 5));
    return { topicId: 'arithmetic', difficulty, stem, options: opts.options, correctIndex: opts.correctIndex, explanation };
  }
  const [v1, v2] = rng.chance(0.5) ? (['A', 'B'] as const) : (['x', 'y'] as const);
  const roll = rng.next();
  if (roll < 0.4) {
    // One equation, two unknowns → UNDERSPECIFIED (§31.5 example).
    const a = rng.int(2, 30);
    const b = rng.int(2, 30);
    const stem = `נתון: ${v1} + ${v2} = ${a + b}. מה הערך של ${v1}?`;
    const explanation = `למשוואה אחת עם שני נעלמים יש פתרונות רבים, למשל ${v1} = ${a} ו־${v2} = ${b}. אי אפשר לקבוע את ${v1} לבדו.`;
    const opts = makeNumberOptions(rng, a, nearNumbers(rng, a, 5));
    return { topicId: 'arithmetic', difficulty, stem, options: opts.options, correctIndex: opts.correctIndex, explanation };
  }
  if (roll < 0.75) {
    const a = rng.int(8, difficulty === 3 ? 90 : 50);
    const b = rng.int(2, a - 1);
    const stem = `נתון: ${v1} + ${v2} = ${a + b} וגם ${v1} − ${v2} = ${a - b}. מה הערך של ${v1}?`;
    const explanation = `מחברים את שתי המשוואות ומקבלים 2${v1} = ${2 * a}, ולכן ${v1} = ${a}.`;
    const opts = makeNumberOptions(rng, a, nearNumbers(rng, a, 5));
    return { topicId: 'arithmetic', difficulty, stem, options: opts.options, correctIndex: opts.correctIndex, explanation };
  }
  const a = rng.int(2, 15);
  const b = a + rng.int(1, 15);
  const stem = `נתון: סכום ${v1} ו־${v2} הוא ${a + b} ומכפלתם היא ${a * b}. מה הערך הקטן מביניהם?`;
  const explanation = `המספרים המתאימים לסכום ${a + b} ולמכפלה ${a * b} הם ${a} ו־${b}. הקטן הוא ${a}.`;
  const opts = makeNumberOptions(rng, a, nearNumbers(rng, a, 5));
  return { topicId: 'arithmetic', difficulty, stem, options: opts.options, correctIndex: opts.correctIndex, explanation };
}

function leverFigure(w1: number, w2: number): FigureSpec {
  const scaleFor = (w: number) => Math.min(1, Math.max(0.45, 0.4 + w / 90));
  return figure(
    [
      cell([shape('circle', { scale: scaleFor(w1) })]),
      cell([shape('segment', { scale: 0.9 })]),
      cell([shape('triangle', { scale: 0.85 })]),
      cell([shape('segment', { scale: 0.9 })]),
      cell([shape('circle', { scale: scaleFor(w2) })]),
    ],
    5,
    { cellSize: 44 },
  );
}

/** §31.2 mechanical reasoning: lever torque comparison (original items). */
export function generateMechanics(rng: Rng, difficulty: Difficulty): RawQuestion {
  const maxW = difficulty === 3 ? 80 : difficulty === 2 ? 50 : 30;
  const balanced = rng.chance(difficulty === 3 ? 0.35 : 0.2);
  let w1 = 0;
  let d1 = 0;
  let w2 = 0;
  let d2 = 0;
  if (balanced) {
    d1 = rng.int(2, difficulty === 3 ? 6 : 4);
    d2 = rng.pick([1, 2, 3, 4, 5].filter((x) => x !== d1));
    const base = rng.int(2, 9);
    w1 = base * d2;
    w2 = base * d1;
  } else {
    w1 = rng.int(5, maxW);
    d1 = rng.int(1, difficulty === 3 ? 6 : 4);
    w2 = rng.int(5, maxW);
    d2 = rng.int(1, difficulty === 3 ? 6 : 4);
    if (w1 * d1 === w2 * d2) w2 += 1;
  }
  const left = w1 * d1;
  const right = w2 * d2;
  const correct =
    left > right ? 'צד שמאל ירד' : right > left ? 'צד ימין ירד' : 'שני הצדדים יישארו מאוזנים';
  const distractors = [
    'צד שמאל ירד',
    'צד ימין ירד',
    'שני הצדדים יישארו מאוזנים',
    'אי אפשר לדעת מן הנתונים',
  ].filter((t) => t !== correct);
  const opts = makeTextOptions(rng, correct, distractors);
  const stem = `מנוף מאוזן על ציר במרכז. בצד שמאל תלוי משא של ${w1} ק״ג במרחק ${d1} מטר מהציר, ובצד ימין משא של ${w2} ק״ג במרחק ${d2} מטר מהציר (ראו איור). מה יקרה כשמשחררים את המנוף?`;
  const explanation = `משווים את המומנטים: בצד שמאל ${w1}×${d1}=${left}, בצד ימין ${w2}×${d2}=${right}. לכן ${correct}.`;
  return {
    topicId: 'mechanics',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation,
    figure: leverFigure(w1, w2),
  };
}

/** §31 English chapter (grade 8+): short English sentence, choose the Hebrew meaning. */
export function generateEnglish(rng: Rng, difficulty: Difficulty): RawQuestion {
  const entry = rng.pick(ENGLISH_BANK);
  const distractors: string[] = [];
  for (const other of rng.shuffle([...ENGLISH_BANK])) {
    if (other.he !== entry.he && !distractors.includes(other.he)) distractors.push(other.he);
    if (distractors.length === 3) break;
  }
  const opts = makeTextOptions(rng, entry.he, distractors);
  const stem = `במשפטים הבאים, מהו התרגום הנכון של המשפט? "${entry.en}"`;
  const explanation = `התרגום הנכון הוא: ${entry.he}`;
  void difficulty;
  return {
    topicId: 'english',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation,
  };
}

export function generateArithmetic(rng: Rng, difficulty: Difficulty): RawQuestion {
  const roll = rng.next();
  const specialChance = difficulty === 1 ? 0.3 : difficulty === 2 ? 0.42 : 0.5;
  if (roll < specialChance) {
    const specials: (() => RawQuestion)[] = [
      () => specialFraction(rng, difficulty),
      () => specialFractionOf(rng, difficulty),
      () => specialPercent(rng, difficulty),
      () => specialDecimal(rng, difficulty),
      () => specialAverage(rng, difficulty),
      () => specialGeometry(rng, difficulty),
      () => specialPower(rng, difficulty),
      () => specialPercentCompare(rng, difficulty),
      () => specialConsecutive(rng, difficulty),
      () => specialProbability(rng, difficulty),
      () => specialCircle(rng, difficulty),
    ];
    if (difficulty >= 2) {
      specials.push(() => specialAlgebra(rng, difficulty));
      specials.push(() => specialDefinedOp(rng, difficulty));
      specials.push(() => specialPercentReverse(rng, difficulty));
      specials.push(() => specialPercentChange(rng, difficulty));
      specials.push(() => specialSystemPair(rng, difficulty));
      specials.push(() => specialTwoDigit(rng, difficulty));
    }
    return rng.pick(specials)();
  }
  const built = buildArithmetic(rng, difficulty);
  const opts = makeNumberOptions(rng, built.correct, built.distractors.filter((n) => n >= 0 && n !== built.correct));
  return {
    topicId: 'arithmetic',
    difficulty,
    stem: built.stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: built.explanation,
  };
}

// ---------------------------------------------------------------- word problems

type WordFrame = {
  build: (rng: Rng, difficulty: Difficulty) => Built;
};

const wordFrames: WordFrame[] = [
  {
    build: (rng, d) => {
      const a = rng.int(5, d === 1 ? 30 : d === 2 ? 90 : 400);
      const b = rng.int(2, d === 1 ? 20 : d === 2 ? 60 : 300);
      return {
        stem: `בכד יש ${a} כדורים אדומים ו־${b} כדורים כחולים. כמה כדורים יש בכד בסך הכול?`,
        correct: a + b,
        distractors: [a + b + 1, a + b - 1, Math.abs(a - b), a + b + 10],
        explanation: `מחברים את שתי הקבוצות: ${a} + ${b} = ${a + b}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const a = rng.int(10, d === 1 ? 40 : d === 2 ? 120 : 500);
      const b = rng.int(2, d === 1 ? 10 : d === 2 ? 60 : 200);
      return {
        stem: `על המדף היו ${a} ספרים. הוסיפו עוד ${b} ספרים. כמה ספרים יש על המדף עכשיו?`,
        correct: a + b,
        distractors: [a + b + 2, a + b - 2, Math.abs(a - b), a + b + 10],
        explanation: `מוסיפים את הספרים החדשים: ${a} + ${b} = ${a + b}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const a = rng.int(10, d === 1 ? 40 : d === 2 ? 150 : 600);
      const b = rng.int(2, a - 1);
      return {
        stem: `בחנות היו ${a} עיפרונים. נמכרו ${b} עיפרונים. כמה עיפרונים נשארו בחנות?`,
        correct: a - b,
        distractors: [a - b + 1, a - b - 1 > 0 ? a - b - 1 : a - b + 2, a + b, a - b + 10],
        explanation: `מחסירים את מה שנמכר: ${a} − ${b} = ${a - b}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const p = rng.int(2, d === 1 ? 5 : 9);
      const q = rng.int(2, d === 1 ? 5 : 10);
      return {
        stem: `כל תפוח עולה ${p} שקלים. כמה עולים ${q} תפוחים?`,
        correct: p * q,
        distractors: [p + q, p * q + p, p * q - p > 0 ? p * q - p : p * q + 1, p * q + q],
        explanation: `כופלים את המחיר במספר הפריטים: ${p} × ${q} = ${p * q}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const b = rng.int(2, d === 1 ? 4 : 8);
      const q = rng.int(2, d === 1 ? 5 : 10);
      const a = b * q;
      return {
        stem: `מחלקים ${a} תפוחים שווה בשווה בין ${b} ילדים. כמה תפוחים יקבל כל ילד?`,
        correct: q,
        distractors: [q + 1, q - 1 > 0 ? q - 1 : q + 2, a + b, q + 2],
        explanation: `מחלקים את הכמות במספר הילדים: ${a} ÷ ${b} = ${q}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const q = rng.int(2, d === 1 ? 5 : 10);
      const boxes = rng.int(2, d === 1 ? 5 : 9);
      return {
        stem: `בכל קופסה יש ${q} בלונים. כמה בלונים יש ב־${boxes} קופסאות?`,
        correct: q * boxes,
        distractors: [q + boxes, q * boxes + q, q * boxes - q > 0 ? q * boxes - q : q * boxes + 1, q * boxes + boxes],
        explanation: `בכל קופסה ${q} בלונים, וב־${boxes} קופסאות יש ${q} × ${boxes} = ${q * boxes} בלונים.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const a = rng.int(8, d === 1 ? 30 : d === 2 ? 90 : 300);
      const b = rng.int(1, a - 1);
      return {
        stem: `בכיתה יש ${a} ילדים. ${b} ילדים יצאו לטיול. כמה ילדים נשארו בכיתה?`,
        correct: a - b,
        distractors: [a - b + 1, a - b - 1 > 0 ? a - b - 1 : a - b + 2, a + b, a - b + 10],
        explanation: `מחסירים את הילדים שיצאו: ${a} − ${b} = ${a - b}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const p = rng.int(2, d === 1 ? 5 : 9);
      const q = rng.int(2, d === 1 ? 5 : 10);
      return {
        stem: `כל מחברת עולה ${p} שקלים. כמה עולות ${q} מחברות?`,
        correct: p * q,
        distractors: [p + q, p * q + p, p * q - p > 0 ? p * q - p : p * q + 1, p * q + q],
        explanation: `${p} שקלים למחברת, ועבור ${q} מחברות משלמים ${p} × ${q} = ${p * q} שקלים.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const q = rng.int(2, d === 1 ? 4 : 8);
      const rows = rng.int(2, d === 1 ? 5 : 9);
      return {
        stem: `בכל שורה בכיתה יש ${q} כיסאות. יש ${rows} שורות. כמה כיסאות יש בכיתה?`,
        correct: q * rows,
        distractors: [q + rows, q * rows + q, q * rows - q > 0 ? q * rows - q : q * rows + 1, q * rows + rows],
        explanation: `כופלים שורות בכיסאות בכל שורה: ${q} × ${rows} = ${q * rows}.`,
      };
    },
  },
  {
    build: (rng, d) => {
      const a = rng.int(6, d === 1 ? 20 : d === 2 ? 40 : 80);
      const b = rng.int(1, a - 1);
      return {
        stem: `על הצלחת היו ${a} עוגיות. אכלו ${b} עוגיות. כמה עוגיות נשארו?`,
        correct: a - b,
        distractors: [a - b + 1, a - b - 1 > 0 ? a - b - 1 : a - b + 2, a + b, a - b + 10],
        explanation: `נשארו ${a} − ${b} = ${a - b} עוגיות.`,
      };
    },
  },
  {
    // Discount then multiply by quantity (two steps).
    build: (rng, d) => {
      const discount = rng.pick(d === 1 ? [10, 20, 50] : [10, 20, 25, 50]);
      const kept = 100 - discount;
      // Pick the original price first (a multiple that keeps the sale
      // price a whole number of shekels), so the stem never shows
      // values like 33.333333333333336.
      const unit = 100 / gcd(kept, 100);
      const original = unit * rng.int(2, d === 3 ? 16 : 12);
      const sale = (original * kept) / 100;
      const q = rng.int(2, d === 1 ? 5 : 9);
      return {
        stem: `מחירה של חולצה ${original} שקלים. בחנות יש מבצע של ${discount}% הנחה על המחיר. כמה עולות ${q} חולצות במבצע?`,
        correct: sale * q,
        distractors: [original * q, sale * q + original, sale * q - sale, original * q - sale],
        explanation: `הנחה של ${discount}% מורידה את המחיר ל־${sale} שקלים לחולצה, ומחיר ${q} חולצות הוא ${sale} × ${q} = ${sale * q}.`,
      };
    },
  },
  {
    // Speed, time and remaining distance (two steps).
    build: (rng, d) => {
      const speed = rng.int(d === 1 ? 30 : 45, d === 1 ? 60 : 90);
      const hours = rng.int(2, d === 1 ? 4 : 6);
      const remaining = rng.int(20, d === 3 ? 240 : 140);
      const total = speed * hours + remaining;
      return {
        stem: `משפחה נוסעת במכונית במהירות של ${speed} קילומטרים בשעה. המרחק הכולל ליעד הוא ${total} קילומטרים. כמה קילומטרים נותרו אחרי ${hours} שעות נסיעה?`,
        correct: total - speed * hours,
        distractors: [speed * hours, total - speed * hours + speed, total - hours, speed + hours],
        explanation: `בכל שעה עוברים ${speed} קילומטרים, ולכן ב־${hours} שעות עוברים ${speed} × ${hours} = ${speed * hours}. מהמרחק הכולל ${total} נשארו ${total - speed * hours} קילומטרים.`,
      };
    },
  },
  {
    // Sharing in a ratio (two steps).
    build: (rng, d) => {
      const pairs: [number, number][] =
        d === 1
          ? [
              [1, 2],
              [2, 3],
              [1, 3],
            ]
          : [
              [2, 3],
              [3, 5],
              [4, 7],
              [3, 7],
              [5, 8],
            ];
      const [a, b] = rng.pick(pairs);
      const k = rng.int(d === 1 ? 4 : 7, d === 3 ? 30 : 18);
      const total = (a + b) * k;
      const larger = Math.max(a, b) * k;
      return {
        stem: `מחלקים ${total} שקלים בין שני אחים ביחס של ${a} ל־${b}. כמה שקלים מקבל האח שמקבל את החלק הגדול יותר?`,
        correct: larger,
        distractors: [total - larger, Math.min(a, b) * k, larger + k, total / 2],
        explanation: `ממחלקים את הסכום ל־${a + b} חלקים שווים ומקבלים כל חלק ${k} שקלים. החלק הגדול הוא ${Math.max(a, b)} חלקים, כלומר ${larger} שקלים.`,
      };
    },
  },
  {
    // Score needed to reach a target average (two steps).
    build: (rng, d) => {
      let target = 85;
      let scores: number[] = [80, 85, 90, 88];
      let needed = 82;
      for (let attempt = 0; attempt < 300; attempt += 1) {
        target = rng.int(d === 1 ? 75 : 80, 95);
        scores = Array.from({ length: 4 }, () => rng.int(55, 98));
        needed = 5 * target - scores.reduce((s, n) => s + n, 0);
        if (needed >= 35 && needed <= 100) break;
      }
      return {
        stem: `ציוניו של תלמיד בארבעה מבחנים הם ${scores.join(', ')}. מה הציון הדרוש לו במבחן החמישי כדי שהממוצע של חמשת המבחנים יהיה ${target} בדיוק?`,
        correct: needed,
        distractors: [needed + 5, needed - 5 > 0 ? needed - 5 : needed + 8, target, needed + 10],
        explanation: `הסכום הדרוש בחמשת המבחנים הוא ${target} × 5 = ${5 * target}. סכום ארבעת המבחנים הקיימים הוא ${scores.reduce((s, n) => s + n, 0)}, ולכן נדרש עוד ${needed}.`,
      };
    },
  },
  {
    // Fraction used, find the remainder (two steps).
    build: (rng, d) => {
      const denom = rng.pick(d === 1 ? [4, 5, 8, 10] : [3, 4, 6, 8, 9, 12]);
      const num = rng.int(1, denom - 1);
      const k = rng.int(d === 1 ? 6 : 9, d === 3 ? 40 : 28);
      const total = denom * k;
      const used = num * k;
      return {
        stem: `במחסן היו ${total} כדורים. בשיעור הספורט השתמשו ב־${num}/${denom} מהכדורים. כמה כדורים נותרו במחסן?`,
        correct: total - used,
        distractors: [used, total - used + k, total - used - k > 0 ? total - used - k : total - used + 2 * k, total / 2],
        explanation: `${num}/${denom} מ־${total} הוא ${used}, ולכן נותרו ${total} פחות ${used}, כלומר ${total - used} כדורים.`,
      };
    },
  },
  {
    // Useful price comparison: cost per item vs total (two steps).
    build: (rng, d) => {
      const packSize = rng.pick([4, 6, 8, 12]);
      const packPriceFactor = rng.int(3, d === 3 ? 9 : 6);
      const packPrice = packSize * packPriceFactor;
      const singlePrice = packPriceFactor + rng.int(3, 9);
      const packs = rng.int(2, d === 1 ? 4 : 7);
      return {
        stem: `חבילה של ${packSize} עטיפות מחברות עולה ${packPrice} שקלים, ומחברת אחת בודדת עולה ${singlePrice} שקלים. כמה חוסך מי שקונה ${packs} חבילות במקום מחברות בודדות?`,
        correct: packs * (packSize * singlePrice - packPrice),
        distractors: [
          packSize * singlePrice - packPrice,
          packs * packPrice,
          packs * (packSize * singlePrice - packPrice) + packPrice,
          packs * singlePrice,
        ],
        explanation: `${packs} מחברות בודדות יעלו ${packSize} × ${singlePrice} = ${packSize * singlePrice} שקלים לחבילה אחת, וחבילה עולה ${packPrice} שקלים. החיסכון לחבילה הוא ${packSize * singlePrice - packPrice} שקלים, וב־${packs} חבילות הוא ${packs * (packSize * singlePrice - packPrice)} שקלים.`,
      };
    },
  },
  {
    // Age ratio in the future (two steps, ratio stays with the age gap).
    build: (rng, d) => {
      const years = rng.pick(d === 1 ? [5, 10] : [4, 6, 8, 10, 12]);
      const multiple = rng.pick([2, 3, 4]);
      const sonFuture = rng.int(years + 5, years + (d === 3 ? 18 : 14));
      const fatherFuture = multiple * sonFuture;
      const sonNow = sonFuture - years;
      const fatherNow = fatherFuture - years;
      return {
        stem: `בעוד ${years} שנים יהיה גיל האב פי ${multiple} מגיל הבן. גיל האב היום הוא ${fatherNow}. בן כמה הבן היום?`,
        correct: sonNow,
        distractors: [sonNow + 2, sonFuture, fatherNow - sonNow],
        explanation: `בעוד ${years} שנים יהיה הבן בן ${sonFuture}, כי האב יהיה אז בן ${fatherFuture} שהוא פי ${multiple}. היום הבן בן ${sonFuture} פחות ${years}, כלומר ${sonNow}.`,
      };
    },
  },
  {
    // Inverse proportion: workers and days.
    build: (rng, d) => {
      const workers1 = rng.int(3, d === 1 ? 5 : 8);
      const days1 = rng.int(4, d === 3 ? 14 : 10);
      const workUnits = workers1 * days1;
      const divisors = [2, 3, 4, 5, 6, 8, 10].filter((n) => workUnits % n === 0 && n !== workers1);
      const workers2 = rng.pick(divisors.length > 0 ? divisors : [workers1]);
      const days2 = workUnits / workers2;
      return {
        stem: `${workers1} פועלים בונים קיר ב־${days1} ימים. תוך כמה ימים יבנו ${workers2} פועלים באותו קצב את אותו קיר?`,
        correct: days2,
        distractors: [days1, days2 + 2, Math.max(1, days1 - 2), workUnits],
        explanation: `סך העבודה הוא ${workers1} × ${days1} = ${workUnits} יחידות עבודה. עם ${workers2} פועלים נדרשים ${workUnits} חלקי ${workers2}, כלומר ${days2} ימים.`,
      };
    },
  },
  {
    // Combined work rates.
    build: (rng, d) => {
      const pairs: [number, number][] =
        d === 1
          ? [
              [6, 3],
              [4, 4],
            ]
          : [
              [6, 3],
              [4, 4],
              [6, 6],
              [6, 12],
              [4, 12],
              [12, 12],
            ];
      const [t1, t2] = rng.pick(pairs);
      const together = (t1 * t2) / (t1 + t2);
      return {
        stem: `ברז א׳ ממלא בריכה ב־${t1} שעות, וברז ב׳ ממלא אותה ב־${t2} שעות. תוך כמה שעות ימלאו שני הברזים יחד את הבריכה?`,
        correct: together,
        distractors: [t1 + t2, together + 1, Math.abs(t1 - t2), (t1 + t2) / 2],
        explanation: `ברז א׳ ממלא בכל שעה חלק אחד מתוך ${t1} מן הבריכה, וברז ב׳ ממלא חלק אחד מתוך ${t2}. כאשר עובדים יחד הזמן המשותף הוא מכפלת הזמנים חלקי סכומם, כלומר ${t1} × ${t2} חלקי ${t1 + t2}, שווה ${together} שעות.`,
      };
    },
  },
  {
    // Speed with minutes conversion.
    build: (rng, d) => {
      const options: [number, number][] =
        d === 1
          ? [
              [60, 30],
              [80, 30],
              [90, 20],
            ]
          : [
              [80, 30],
              [90, 40],
              [60, 50],
              [120, 20],
              [75, 40],
              [100, 30],
            ];
      const [speed, minutes] = rng.pick(options);
      const distance = (speed * minutes) / 60;
      return {
        stem: `רכבת נוסעת במהירות קבועה של ${speed} קמ״ש. כמה מרחק תעבור הרכבת ב־${minutes} דקות?`,
        correct: distance,
        distractors: [speed * (minutes / 60) + speed / 6, distance + 10, speed * 2, distance - 10 > 0 ? distance - 10 : distance + 20],
        explanation: `${minutes} דקות הן ${minutes / 60} שעה. המרחק הוא מהירות כפול זמן: ${speed} × ${minutes / 60} = ${distance} קילומטרים.`,
      };
    },
  },
  {
    // Constant age difference and sum of ages.
    build: (rng, d) => {
      const son = rng.int(d === 1 ? 6 : 9, d === 3 ? 20 : 16);
      const diffYears = rng.int(18, 32);
      const father = son + diffYears;
      const askSon = rng.chance(0.65);
      return {
        stem: `הפרש הגילאים בין אב לבנו הוא ${diffYears} שנים, וסכום גיליהם ${son + father}. בן כמה ${askSon ? 'הבן' : 'האב'} היום?`,
        correct: askSon ? son : father,
        distractors: [askSon ? father : son, Math.abs(father - son), son + diffYears / 2, Math.max(2, son - 3)],
        explanation: `הפרש הגילאים נשאר קבוע תמיד. אם הבן בן ${son}, האב בן ${father}, כי ${father} פחות ${son} שווה ${diffYears}, והסכום הוא ${son + father}.`,
      };
    },
  },
  {
    // Two-item shopping system (notebooks and pens).
    build: (rng, d) => {
      const notebook = rng.int(4, d === 3 ? 14 : 11);
      let pen = rng.int(2, 9);
      if (pen === notebook) pen += 1;
      const totalA = 3 * notebook + 2 * pen;
      const totalB = 2 * notebook + 3 * pen;
      const askNotebook = rng.chance(0.6);
      return {
        stem: `מחיר של 3 מחברות ו־2 עטים הוא ${totalA} שקלים. מחיר של 2 מחברות ו־3 עטים הוא ${totalB} שקלים. מה מחיר ${askNotebook ? 'מחברת אחת' : 'עט אחד'}?`,
        correct: askNotebook ? notebook : pen,
        distractors: [askNotebook ? pen : notebook, notebook + pen, Math.abs(notebook - pen) + 2],
        explanation: `מחברים את שתי הקניות ומקבלים 5 מחברות ו־5 עטים, כלומר מחיר זוג אחד של מחברת ועט הוא ${(totalA + totalB) / 5} שקלים. ההפרש בין שתי הקניות הוא ${Math.abs(totalA - totalB)} שקלים, וזהו ההפרש בין מחיר מחברת למחיר עט. לכן המחיר הגדול מבין השניים הוא ${Math.max(notebook, pen)}, והמחיר הקטן הוא ${Math.min(notebook, pen)}. המחיר המבוקש הוא ${askNotebook ? notebook : pen}.`,
      };
    },
  },
  {
    // Average speed over a two-part trip.
    build: (rng, d) => {
      const legs: [number, number, number, number][] =
        d === 1
          ? [
              [60, 2, 80, 1],
              [40, 3, 60, 2],
            ]
          : [
              [80, 1.5, 60, 1],
              [90, 2, 60, 1],
              [60, 2, 80, 2],
              [40, 3, 60, 2],
              [100, 1, 70, 2],
              [50, 2, 70, 2],
            ];
      const [v1, t1, v2, t2] = rng.pick(legs);
      const d1 = v1 * t1;
      const d2 = v2 * t2;
      const totalDistance = d1 + d2;
      const totalTime = t1 + t2;
      const average = totalDistance / totalTime;
      const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
      return {
        stem: `רכב נסע במהירות ${v1} קמ״ש במשך ${fmt(t1)} שעות, ולאחר מכן במהירות ${v2} קמ״ש במשך ${fmt(t2)} שעות. מה הייתה המהירות הממוצעת של הרכב בכל הנסיעה?`,
        correct: average,
        distractors: [(v1 + v2) / 2 + 5, average + 10, Math.abs(v1 - v2)],
        explanation: `המרחק הכולל הוא ${fmt(d1)} ועוד ${fmt(d2)}, כלומר ${fmt(totalDistance)} קילומטרים. הזמן הכולל הוא ${fmt(totalTime)} שעות. המהירות הממוצעת היא המרחק הכולל חלקי הזמן הכולל, כלומר ${fmt(average)} קמ״ש, ולא פשוט הממוצע של שתי המהירויות.`,
      };
    },
  },
];

export function generateWordProblem(rng: Rng, difficulty: Difficulty): RawQuestion {
  const frame = rng.pick(wordFrames);
  const built = frame.build(rng, difficulty);
  const opts = makeNumberOptions(rng, built.correct, built.distractors.filter((n) => n >= 0 && n !== built.correct));
  return {
    topicId: 'wordproblems',
    difficulty,
    stem: built.stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: built.explanation,
  };
}

// ---------------------------------------------------------------- number series

export function generateSeries(rng: Rng, difficulty: Difficulty): RawQuestion {
  type Pattern = {
    terms: number[];
    rule: string;
    hide: number;
  };
  let pattern: Pattern;

  if (difficulty === 1) {
    const descending = rng.chance(0.35);
    const step = rng.int(2, 12);
    if (descending) {
      const start = rng.int(60, 160);
      const terms = [start, start - step, start - 2 * step, start - 3 * step, start - 4 * step];
      pattern = { terms, rule: `כל מספר קטן מהקודם ב־${step}.`, hide: rng.chance(0.6) ? 4 : 3 };
    } else {
      const start = rng.int(15, 90);
      const terms = [start, start + step, start + 2 * step, start + 3 * step, start + 4 * step];
      pattern = { terms, rule: `הסדרה עולה ב־${step} בכל צעד.`, hide: rng.chance(0.6) ? 4 : rng.chance(0.5) ? 3 : 2 };
    }
  } else if (difficulty === 2) {
    const mode = rng.pick(['asc', 'desc', 'mul', 'alternate', 'mulAdd', 'fib'] as const);
    if (mode === 'asc') {
      const start = rng.int(25, 140);
      const step = rng.int(3, 15);
      const terms = [start, start + step, start + 2 * step, start + 3 * step, start + 4 * step];
      pattern = { terms, rule: `כל מספר גדול מהקודם ב־${step}.`, hide: rng.chance(0.5) ? 4 : 2 };
    } else if (mode === 'desc') {
      const step = rng.int(3, 14);
      const start = rng.int(120, 260);
      const terms = [start, start - step, start - 2 * step, start - 3 * step, start - 4 * step];
      pattern = { terms, rule: `כל מספר קטן מהקודם ב־${step}.`, hide: rng.chance(0.6) ? 4 : 3 };
    } else if (mode === 'mul') {
      const ratio = rng.pick([2, 3]);
      const start = rng.int(2, 9);
      const terms = [start, start * ratio, start * ratio * ratio, start * ratio ** 3, start * ratio ** 4];
      pattern = { terms, rule: `כל מספר גדול פי ${ratio} מהקודם.`, hide: rng.chance(0.7) ? 4 : 3 };
    } else if (mode === 'mulAdd') {
      const add = rng.int(1, 3);
      const terms = [rng.int(2, 7)];
      for (let i = 0; i < 4; i += 1) terms.push(terms[terms.length - 1] * 2 + add);
      pattern = { terms, rule: `כל מספר הוא כפל ב־2 של הקודם ועוד ${add}.`, hide: 4 };
    } else if (mode === 'fib') {
      const terms = [rng.int(1, 3), rng.int(2, 5)];
      for (let i = 0; i < 3; i += 1) terms.push(terms[terms.length - 1] + terms[terms.length - 2]);
      pattern = { terms, rule: 'כל איבר הוא סכום שני האיברים הקודמים לו.', hide: 4 };
    } else {
      const up = rng.int(4, 12);
      const down = rng.int(1, up - 1);
      const start = rng.int(15, 40);
      const terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(i % 2 === 0 ? terms[terms.length - 1] + up : terms[terms.length - 1] - down);
      }
      pattern = { terms, rule: `הסדרה עולה ב־${up} ואז יורדת ב־${down}, וחוזר חלילה.`, hide: 4 };
    }
  } else {
    const mode = rng.pick(['alternate', 'geometric', 'twostep', 'interleaved', 'primes', 'squares', 'mulAdd', 'fib'] as const);
    if (mode === 'alternate') {
      const up = rng.int(5, 15);
      const down = rng.int(2, up - 1);
      const start = rng.int(20, 60);
      const terms = [start];
      for (let i = 0; i < 4; i += 1) {
        terms.push(i % 2 === 0 ? terms[terms.length - 1] + up : terms[terms.length - 1] - down);
      }
      pattern = { terms, rule: `הסדרה עולה ב־${up} ואז יורדת ב־${down}, וחוזר חלילה.`, hide: 4 };
    } else if (mode === 'geometric') {
      const ratio = rng.pick([2, 3]);
      const start = rng.int(1, 6);
      const terms = [start, start * ratio, start * ratio ** 2, start * ratio ** 3, start * ratio ** 4];
      pattern = { terms, rule: `כל מספר גדול פי ${ratio} מהקודם.`, hide: 4 };
    } else if (mode === 'twostep') {
      const start = rng.int(3, 20);
      const d1 = rng.int(3, 8);
      const grow = rng.int(1, 3);
      // Differences grow by a constant amount at every step: d1, d1+grow, d1+2*grow, ...
      const terms = [start];
      for (let i = 0; i < 4; i += 1) terms.push(terms[terms.length - 1] + d1 + i * grow);
      pattern = { terms, rule: `ההפרש גדל בכל צעד: מתחילים ב־${d1} ומוסיפים ${grow} בכל צעד.`, hide: 4 };
    } else if (mode === 'interleaved') {
      const a0 = rng.int(3, 20);
      const aStep = rng.int(2, 9);
      const b0 = rng.int(30, 90);
      const bStep = rng.int(3, 12);
      const terms = [a0, b0, a0 + aStep, b0 + bStep, a0 + 2 * aStep, b0 + 2 * bStep];
      pattern = {
        terms,
        rule: `במקומות האי־זוגיים הסדרה עולה ב־${aStep}, ובמקומות הזוגיים היא עולה ב־${bStep}.`,
        hide: 5,
      };
    } else if (mode === 'primes') {
      const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];
      const startIndex = rng.int(0, primes.length - 5);
      const terms = primes.slice(startIndex, startIndex + 5);
      pattern = { terms, rule: 'המספרים הם מספרים ראשוניים עוקבים.', hide: 4 };
    } else if (mode === 'mulAdd') {
      const mult = rng.pick([2, 3]);
      const add = rng.int(1, 5);
      const terms = [rng.int(2, 8)];
      for (let i = 0; i < 4; i += 1) terms.push(terms[terms.length - 1] * mult + add);
      pattern = { terms, rule: `כל מספר הוא כפל ב־${mult} של הקודם ועוד ${add}.`, hide: 4 };
    } else if (mode === 'fib') {
      const terms = [rng.int(2, 6), rng.int(3, 9)];
      for (let i = 0; i < 3; i += 1) terms.push(terms[terms.length - 1] + terms[terms.length - 2]);
      pattern = { terms, rule: 'כל איבר הוא סכום שני האיברים הקודמים לו.', hide: 4 };
    } else {
      const offset = rng.int(-3, 10);
      const base = rng.int(4, 9);
      const terms = Array.from({ length: 5 }, (_, i) => (base + i) * (base + i) + offset);
      pattern = { terms, rule: `כל איבר הוא ריבוע של מספר עוקב בתוספת ${offset >= 0 ? offset : `שלילית ${Math.abs(offset)}`}.`, hide: 4 };
    }
  }

  const hidden = pattern.terms[pattern.hide];
  const display = pattern.terms.map((t, i) => (i === pattern.hide ? '□' : String(t)));
  const stem = `מהו המספר החסר בסדרה? ${display.join(', ')}`;
  const distractors = nearNumbers(rng, hidden, Math.max(1, Math.round(hidden / 4)));
  const opts = makeNumberOptions(rng, hidden, distractors);
  return {
    topicId: 'series',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: pattern.rule,
  };
}

// ---------------------------------------------------------------- figures

const SHAPE_NAMES: Partial<Record<ShapeKind, { one: string; many: string }>> = {
  circle: { one: 'עיגול', many: 'עיגולים' },
  square: { one: 'ריבוע', many: 'ריבועים' },
  triangle: { one: 'משולש', many: 'משולשים' },
  star: { one: 'כוכב', many: 'כוכבים' },
  diamond: { one: 'מעוין', many: 'מעוינים' },
  pentagon: { one: 'מחומש', many: 'מחומשים' },
};

function cornerFigure(corner: 0 | 1 | 2 | 3): FigureSpec {
  // 0 = top-right, 1 = bottom-right, 2 = bottom-left, 3 = top-left
  const positions = [
    { dx: 0.3, dy: -0.3 },
    { dx: 0.3, dy: 0.3 },
    { dx: -0.3, dy: 0.3 },
    { dx: -0.3, dy: -0.3 },
  ];
  const p = positions[corner];
  return figure(
    [
      cell([
        shape('square', { fill: 'outline', scale: 0.9 }),
        shape('circle', { fill: 'solid', scale: 0.3, dx: p.dx, dy: p.dy }),
      ]),
    ],
    1,
  );
}

function generateLatinMatrix(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon'] as ShapeKind[]).slice(0, 3);
  const cells: FigureCell[] = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const idx = (r + c) % 3;
      cells.push(cell([shape(kinds[idx], { fill: 'solid', scale: 0.72 })]));
    }
  }
  const missing = rng.int(0, 8);
  const missingRow = Math.floor(missing / 3);
  const missingCol = missing % 3;
  // The filled grid is a Latin square: cell (r, c) holds kinds[(r + c) % 3].
  // (Using missing % 3 here was the bug: it ignores the row.)
  const correctKind = kinds[(missingRow + missingCol) % 3];
  const shown = cells.map((value, index) => (index === missing ? qCell() : value));
  const extra = (['heart', 'hexagon', 'moon', 'arrow'] as ShapeKind[]).find((k) => !kinds.includes(k)) ?? 'heart';
  const wrongKinds = [...kinds.filter((k) => k !== correctKind), extra];
  const wrong = wrongKinds.map((k) => shapeFigure(shape(k, { fill: 'solid', scale: 0.72 })));
  const opts = makeFigureOptions(rng, shapeFigure(shape(correctKind, { fill: 'solid', scale: 0.72 })), wrong);
  const nameOf = (kind: ShapeKind) => SHAPE_NAMES[kind]?.one ?? kind;
  const rowNames = [0, 1, 2]
    .filter((c) => c !== missingCol)
    .map((c) => cells[missingRow * 3 + c].shapes[0].kind)
    .map(nameOf);
  const colNames = [0, 1, 2]
    .filter((r) => r !== missingRow)
    .map((r) => cells[r * 3 + missingCol].shapes[0].kind)
    .map(nameOf);
  const rowLabel = ['הראשונה', 'השנייה', 'השלישית'][missingRow];
  const colLabel = ['הראשון', 'השני', 'השלישי'][missingCol];
  return {
    topicId: 'figures',
    difficulty,
    stem: 'איזו צורה חסרה במשבצת המסומנת?',
    figure: matrixFigure(shown),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation:
      `בכל שורה ובכל טור כל צורה מופיעה פעם אחת בדיוק. ` +
      `בשורה ${rowLabel} כבר מופיעים ${rowNames[0]} ו${rowNames[1]}, ובטור ${colLabel} כבר מופיעים ${colNames[0]} ו${colNames[1]}. ` +
      `לכן במשבצת החסרה מופיע ${nameOf(correctKind)} — הצורה היחידה שעדיין לא הופיעה שם.`,
  };
}

const FILL_NAMES: Record<string, string> = {
  solid: 'מלא',
  outline: 'לבן',
  hatch: 'מקווקו',
};

function generateFillStyleMatrix(rng: Rng): RawQuestion {
  const kind = rng.pick(['circle', 'square', 'triangle', 'star'] as ShapeKind[]);
  const fills = rng.shuffle(['solid', 'outline', 'hatch'] as const);
  const cells: FigureCell[] = [];
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      cells.push(cell([shape(kind, { fill: fills[(r + c) % 3], scale: 0.72 })]));
    }
  }
  const missing = rng.int(0, 8);
  const missingRow = Math.floor(missing / 3);
  const missingCol = missing % 3;
  // Same Latin-square rule as the shape matrix: fill at (r, c) is fills[(r + c) % 3].
  const correctFill = fills[(missingRow + missingCol) % 3];
  const shown = cells.map((value, index) => (index === missing ? qCell() : value));
  const wrong = fills.filter((f) => f !== correctFill).map((f) => shapeFigure(shape(kind, { fill: f, scale: 0.72 })));
  wrong.push(shapeFigure(shape('hexagon', { fill: correctFill, scale: 0.72 })));
  const opts = makeFigureOptions(rng, shapeFigure(shape(kind, { fill: correctFill, scale: 0.72 })), wrong);
  const rowLabel = ['הראשונה', 'השנייה', 'השלישית'][missingRow];
  const colLabel = ['הראשון', 'השני', 'השלישי'][missingCol];
  return {
    topicId: 'figures',
    difficulty: 2,
    stem: 'הצורה אותה בכל המשבצות. מהו המילוי שחסר במשבצת המסומנת?',
    figure: matrixFigure(shown),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation:
      `בכל שורה ובכל טור מופיע כל סוג מילוי פעם אחת: מלא, לבן ומקווקו. ` +
      `בשורה ${rowLabel} ובטור ${colLabel} כבר מופיעים שני סוגי המילוי האחרים, ` +
      `ולכן במשבצת החסרה מופיע מילוי ${FILL_NAMES[correctFill]} באותה צורה.`,
  };
}

function generateCounting(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(Object.keys(SHAPE_NAMES) as ShapeKind[]).slice(0, 4);
  const target = kinds[0];
  const cellsCount = difficulty === 1 ? 6 : 9;
  const targetCount = rng.int(3, Math.min(difficulty === 3 ? 7 : 5, cellsCount - 1));
  const cells: FigureCell[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    cells.push(cell([shape(target, { fill: i % 2 === 0 ? 'solid' : 'outline', scale: 0.6 })]));
  }
  while (cells.length < cellsCount) {
    const kind = rng.pick(kinds.slice(1));
    cells.push(cell([shape(kind, { fill: rng.chance(0.5) ? 'solid' : 'outline', scale: 0.6 })]));
  }
  const ordered = rng.shuffle(cells);
  const name = SHAPE_NAMES[target] ?? { one: 'צורה', many: 'צורות' };
  const finalCount = targetCount;
  const opts = makeNumberOptions(rng, finalCount, nearNumbers(rng, finalCount, 2));
  return {
    topicId: 'figures',
    difficulty,
    stem: `כמה ${name.many} יש בציור?`,
    figure: matrixFigure(ordered, 3),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `ספרו את כל ה${name.many} בציור: יש ${finalCount}.`,
  };
}
export function generateOddShape(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon', 'heart', 'moon'] as ShapeKind[]);
  const commonKind = kinds[0];
  const oddKind = kinds[1];
  const fill = rng.pick(['solid', 'outline', 'hatch'] as const);
  const common = Array.from({ length: 3 }, () => shapeFigure(shape(commonKind, { fill, scale: 0.8 })));
  const odd = shapeFigure(shape(oddKind, { fill, scale: 0.8 }));
  const items = [odd, ...common];
  const order = rng.shuffle(items.map((_, i) => i));
  return {
    topicId: 'figures',
    difficulty,
    stem: 'איזו צורה אינה מתאימה לשאר?',
    options: order.map((i) => ({ figure: items[i] })),
    correctIndex: order.indexOf(0),
    explanation: 'שלוש צורות זהות, וצורה אחת שונה מהן. היא זאת שאינה מתאימה.',
  };
}

function generateShapeCycle(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(['circle', 'square', 'triangle', 'star', 'diamond'] as ShapeKind[]).slice(0, 3);
  const fills = rng.pick(['solid', 'outline'] as const);
  const start = rng.int(0, 2);
  const seq = Array.from({ length: 4 }, (_, i) => kinds[(start + i) % 3]);
  const next = kinds[(start + 4) % 3];
  const shown = seq.map((k) => cell([shape(k, { fill: fills, scale: 0.72 })]));
  shown.push(qCell());
  const wrong = kinds.filter((k) => k !== next).map((k) => shapeFigure(shape(k, { fill: fills, scale: 0.72 })));
  wrong.push(shapeFigure(shape('pentagon', { fill: fills, scale: 0.72 })));
  const opts = makeFigureOptions(rng, shapeFigure(shape(next, { fill: fills, scale: 0.72 })), wrong);
  return {
    topicId: 'figures',
    difficulty,
    stem: 'הסתכלו על הסדרה. איזו צורה תבוא במקום סימן השאלה?',
    figure: figure(shown, 5, { cellSize: 78 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'הצורות חוזרות על עצמן באותו סדר, ולכן ממשיכות מההתחלה.',
  };
}

function generateRotation(rng: Rng): RawQuestion {
  const startCorner = rng.int(0, 3) as 0 | 1 | 2 | 3;
  const quarterTurns = 1;
  const correctCorner = ((startCorner + quarterTurns) % 4) as 0 | 1 | 2 | 3;
  const wrongCorners = [0, 1, 2, 3].filter((c) => c !== correctCorner);
  const wrong = wrongCorners.map((c) => cornerFigure(c as 0 | 1 | 2 | 3));
  const opts = makeFigureOptions(rng, cornerFigure(correctCorner), wrong);
  return {
    topicId: 'figures',
    difficulty: 3,
    stem: 'העיגול הקטן נמצא בפינה. איך תיראה הצורה לאחר סיבוב של רבע סיבוב בכיוון השעון?',
    figure: cornerFigure(startCorner),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'סיבוב ברבע סיבוב מזיז את העיגול פינה אחת בכיוון השעון.',
  };
}

function generateMirror(rng: Rng): RawQuestion {
  const startCorner = rng.int(0, 3) as 0 | 1 | 2 | 3;
  const mirrorMap: Record<number, 0 | 1 | 2 | 3> = { 0: 3, 1: 2, 2: 1, 3: 0 };
  const correctCorner = mirrorMap[startCorner];
  const wrongCorners = [0, 1, 2, 3].filter((c) => c !== correctCorner);
  const wrong = wrongCorners.map((c) => cornerFigure(c as 0 | 1 | 2 | 3));
  const opts = makeFigureOptions(rng, cornerFigure(correctCorner), wrong);
  return {
    topicId: 'figures',
    difficulty: 3,
    stem: 'העיגול הקטן נמצא בפינה. איך תיראה הצורה לאחר שיקוף במראה אנכית?',
    figure: cornerFigure(startCorner),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'שיקוף במראה אנכית מחליף בין שמאל לימין, ולכן העיגול עובר לפינה הנגדית באותה שורה.',
  };
}

function generateGrowing(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(['circle', 'square', 'triangle', 'star', 'diamond', 'pentagon'] as ShapeKind[]);
  const kind = kinds[0];
  const fill = rng.pick(['solid', 'outline'] as const);
  const round2 = (n: number) => Math.round(n * 100) / 100;
  const startScale = rng.pick([0.35, 0.4, 0.45]);
  const stepScale = rng.pick([0.1, 0.15, 0.2]);
  const scales = [0, 1, 2, 3].map((i) => round2(startScale + i * stepScale));
  const shown = scales.map((scale) => cell([shape(kind, { fill, scale })]));
  shown.push(qCell());
  const correctScale = round2(startScale + 4 * stepScale);
  const wrongPool = [0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95, 1.0].filter(
    (s) => Math.abs(s - correctScale) > 0.01,
  );
  const wrongScales = rng.shuffle(wrongPool).slice(0, 3);
  const wrong = wrongScales.map((scale) =>
    shapeFigure(shape(kind, { fill, scale })),
  );
  const opts = makeFigureOptions(rng, shapeFigure(shape(kind, { fill, scale: correctScale })), wrong);
  return {
    topicId: 'figures',
    difficulty,
    stem: 'הסתכלו על הסדרה. הצורה גדלה בכל צעד. איזו צורה תבוא במקום סימן השאלה?',
    figure: figure(shown, 5, { cellSize: 78 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'הצורה גדלה באותו קצב בכל צעד, ולכן הצורה הבאה היא הגדולה ביותר בסדרה.',
  };
}

const DOT_POSITIONS: [number, number][] = [
  [0, -0.3],
  [0.28, -0.18],
  [0.28, 0.18],
  [0, 0.3],
  [-0.28, 0.18],
  [-0.28, -0.18],
];

const SIDES_TO_KIND: Record<number, ShapeKind> = {
  3: 'triangle',
  4: 'square',
  5: 'pentagon',
  6: 'hexagon',
};

function dottedShapeCell(sides: number, dotIndex: number, fill: 'solid' | 'outline'): FigureCell {
  const kind = SIDES_TO_KIND[sides] ?? 'triangle';
  const [dx, dy] = DOT_POSITIONS[dotIndex % DOT_POSITIONS.length];
  return cell([
    shape(kind, { fill, scale: 0.8 }),
    shape('circle', { fill: 'solid', scale: 0.26, dx, dy }),
  ]);
}

function generateDotSeries(rng: Rng, difficulty: Difficulty): RawQuestion {
  const startSides = rng.pick([3, 4]);
  const startDot = rng.int(0, 5);
  const fill = rng.pick(['solid', 'outline'] as const);
  const sidesSeq = [0, 1, 2, 3].map((i) => {
    const s = startSides + i;
    return s > 6 ? 3 + (s - 7) : s;
  });
  const shown = sidesSeq.map((sides, i) => dottedShapeCell(sides, startDot + i, fill));
  shown.push(qCell());
  const nextSidesRaw = startSides + 4;
  const nextSides = nextSidesRaw > 6 ? 3 + (nextSidesRaw - 7) : nextSidesRaw;
  const nextDot = startDot + 4;
  const correctCell = dottedShapeCell(nextSides, nextDot, fill);
  const wrongCells = [
    dottedShapeCell(nextSides, nextDot + 2, fill),
    dottedShapeCell(nextSides === 3 ? 6 : nextSides - 1, nextDot, fill),
    dottedShapeCell(nextSides, nextDot - 1, fill),
  ];
  const opts = makeFigureOptions(
    rng,
    figure([correctCell], 1),
    wrongCells.map((c) => figure([c], 1)),
  );
  return {
    topicId: 'figures',
    difficulty,
    stem: 'הסתכלו על הסדרה. מספר הצלעות גדל בכל צעד והנקודה מתקדמת סביב הצורה. איזו צורה תבוא במקום סימן השאלה?',
    figure: figure(shown, 5, { cellSize: 78 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'בכל צעד מתווספת צלע אחת, והנקודה עוברת פינה אחת בכיוון השעון סביב הצורה.',
  };
}

function generatePaperFold(rng: Rng): RawQuestion {
  const dx = rng.pick([-0.24, 0.24]);
  const dy = rng.pick([-0.24, 0.24]);
  const folded = figure(
    [
      cell([
        shape('square', { fill: 'outline', scale: 0.85 }),
        shape('circle', { fill: 'solid', scale: 0.3, dx, dy }),
      ]),
    ],
    1,
  );
  const gridFor = (offsets: [number, number][]): FigureSpec =>
    figure(
      offsets.map(([ox, oy]) =>
        cell([
          shape('square', { fill: 'outline', scale: 0.8 }),
          shape('circle', { fill: 'solid', scale: 0.3, dx: ox, dy: oy }),
        ]),
      ),
      2,
      { showGrid: true, cellSize: 64 },
    );
  const correctOffsets: [number, number][] = [
    [dx, dy],
    [-dx, dy],
    [dx, -dy],
    [-dx, -dy],
  ];
  const correct = gridFor(correctOffsets);
  const wrongs = [
    gridFor([
      [dx, dy],
      [dx, dy],
      [dx, dy],
      [dx, dy],
    ]),
    gridFor([
      [dx, dy],
      [-dx, dy],
      [dx, dy],
      [-dx, dy],
    ]),
    gridFor([
      [dx, dy],
      [dx, dy],
      [dx, -dy],
      [dx, -dy],
    ]),
  ];
  const opts = makeFigureOptions(rng, correct, wrongs);
  return {
    topicId: 'figures',
    difficulty: 3,
    stem: 'דף ריבועי מקופל לשניים מימין לשמאל ואחר כך מלמעלה למטה, ונוקב חור בנקודה המסומנת. כיצד ייראה הדף לאחר פתיחתו?',
    figure: folded,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'בפתיחה משתקף החור שיקוף מראה בכל קיפול: פעם אחת אופקית ופעם אחת אנכית, ולכן מתקבלים ארבעה חורים סימטריים.',
  };
}

function generateNetOpposite(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds: [ShapeKind, string][] = [
    ['circle', 'העיגול'],
    ['square', 'הריבוע'],
    ['triangle', 'המשולש'],
    ['star', 'הכוכב'],
    ['pentagon', 'המחומש'],
    ['diamond', 'המעוין'],
  ];
  const shuffled = rng.shuffle(kinds);
  // Net layout (3 cols x 4 rows): extra on top of the up face.
  const layout: { index: number; face: number }[] = [
    { index: 1, face: 0 },
    { index: 4, face: 1 },
    { index: 6, face: 2 },
    { index: 7, face: 3 },
    { index: 8, face: 4 },
    { index: 10, face: 5 },
  ];
  const oppositePairs: [number, number][] = [
    [3, 0],
    [1, 5],
    [2, 4],
  ];
  const cells: FigureCell[] = Array.from({ length: 12 }, () => ({ shapes: [] }));
  for (const placed of layout) {
    const kind = shuffled[placed.face][0];
    cells[placed.index] = cell([shape(kind, { fill: 'solid', scale: 0.72 })]);
  }
  const pair = rng.pick(oppositePairs);
  const askedFace = rng.pick(pair);
  const askedKind = shuffled[askedFace];
  const correctFace = pair[0] === askedFace ? pair[1] : pair[0];
  const correctKind = shuffled[correctFace];
  const wrongKinds = shuffled.filter((_entry, i) => i !== askedFace && i !== correctFace);
  const wrongs = rng.shuffle(wrongKinds).slice(0, 3).map((entry) =>
    shapeFigure(shape(entry[0], { fill: 'solid', scale: 0.72 })),
  );
  const opts = makeFigureOptions(
    rng,
    shapeFigure(shape(correctKind[0], { fill: 'solid', scale: 0.72 })),
    wrongs,
  );
  return {
    topicId: 'figures',
    difficulty,
    stem: `ברשת הקובייה שלפניכם, איזו צורה תימצא על הפאה הנגדית לזו שעליה ${askedKind[1]}?`,
    figure: figure(cells, 3, { showGrid: true, cellSize: 64 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `כאשר מקפלים את הרשת לקובייה, ${correctKind[1]} נמצא על הפאה הנגדית ל${askedKind[1]}.`,
  };
}

function segmentShape(x1: number, y1: number, x2: number, y2: number): Shape {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const len = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return shape('segment', { scale: len, rotation: angle, dx: mx, dy: my, fill: 'solid' });
}

function generateTriangleCount(rng: Rng, difficulty: Difficulty): RawQuestion {
  const divisions = difficulty === 3 ? rng.pick([3, 4]) : 3;
  const apex: [number, number] = [0, -0.42];
  const baseY = 0.38;
  const baseLeft: [number, number] = [-0.42, baseY];
  const baseRight: [number, number] = [0.42, baseY];
  const segments: Shape[] = [
    segmentShape(apex[0], apex[1], baseLeft[0], baseLeft[1]),
    segmentShape(apex[0], apex[1], baseRight[0], baseRight[1]),
    segmentShape(baseLeft[0], baseLeft[1], baseRight[0], baseRight[1]),
  ];
  for (let i = 1; i < divisions; i += 1) {
    const x = -0.42 + (0.84 * i) / divisions;
    segments.push(segmentShape(apex[0], apex[1], x, baseY));
  }
  const correct = (divisions * (divisions + 1)) / 2;
  const opts = makeNumberOptions(rng, correct, nearNumbers(rng, correct, 3));
  const parts: string[] = [];
  for (let size = 1; size <= divisions; size += 1) parts.push(`${divisions - size + 1} בגודל ${size}`);
  return {
    topicId: 'figures',
    difficulty,
    stem: 'כמה משולשים מופיעים בציור?',
    figure: figure([cell(segments)], 1, { cellSize: 220 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `סופרים לפי גודל: יש ${parts.join(', ')}. בסך הכול ${correct} משולשים.`,
  };
}

function generateCubeCount(rng: Rng, difficulty: Difficulty): RawQuestion {
  const patterns: [number, number][][] = [
    [
      [3, 2],
      [2, 2],
      [1, 1],
    ],
    [
      [3, 3],
      [2, 2],
    ],
    [
      [4, 2],
      [3, 1],
      [2, 1],
    ],
    [
      [2, 2],
      [2, 2],
      [1, 1],
    ],
    [
      [4, 3],
      [3, 2],
      [2, 1],
    ],
  ];
  const layers = rng.pick(patterns);
  void difficulty;
  const total = layers.reduce((sum, [w, d]) => sum + w * d, 0);
  const maxWidth = Math.max(...layers.map(([w]) => w));
  const colHeights: number[] = Array.from({ length: maxWidth }, (_, x) =>
    layers.filter(([w]) => w > x).length,
  );
  const maxHeight = Math.max(...colHeights);
  const cells: FigureCell[] = [];
  for (let row = 0; row < maxHeight; row += 1) {
    const heightFromBottom = maxHeight - row;
    for (let col = 0; col < maxWidth; col += 1) {
      cells.push(
        heightFromBottom <= colHeights[col]
          ? cell([shape('square', { fill: 'solid', scale: 0.78 })])
          : { shapes: [] },
      );
    }
  }
  const layerText = layers
    .map(([w, d], i) => `שכבה ${i + 1}: ${w}×${d}`)
    .join(', ');
  const opts = makeNumberOptions(rng, total, nearNumbers(rng, total, 4));
  return {
    topicId: 'figures',
    difficulty,
    stem: `מבנה קוביות בנוי בשכבות (הציור מראה את המבנה מלפנים): ${layerText}. מה המספר הכולל של הקוביות במבנה?`,
    figure: figure(cells, maxWidth, { showGrid: true, cellSize: 56 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `סופרים שכבה אחר שכבה: ${layers.map(([w, d]) => `${w}×${d}=${w * d}`).join(', ')}. בסך הכול ${total} קוביות.`,
  };
}

function generateLever(rng: Rng, difficulty: Difficulty): RawQuestion {
  const scenarios: { stem: string; correct: string; wrongs: string[]; explanation: string }[] = [
    {
      stem: 'שני אנשים נושאים מוט עם משא כבד תלוי עליו. המשא קרוב יותר לאיש הראשון. מי מהם מרגיש משא כבד יותר?',
      correct: 'האיש הראשון, כי המשא קרוב אליו',
      wrongs: [
        'האיש השני, כי המשא רחוק ממנו',
        'שניהם מרגישים בדיוק אותו הדבר',
        'אף אחד, כי המוט מאוזן',
      ],
      explanation: 'ככל שהמשא קרוב יותר לכתף של האיש, כך חלק גדול יותר מן המשקל נשען עליו.',
    },
    {
      stem: 'שתי משקולות שוות תלויות על מוט מאוזן. משקולת אחת תלויה במרחק כפול מן השנייה ממרכז האיזון. איזה צד יורד?',
      correct: 'הצד הרחוק יותר ממרכז האיזון',
      wrongs: ['הצד הקרוב יותר ממרכז האיזון', 'שני הצדדים נשארים מאוזנים', 'הצד הכבד יותר תמיד'],
      explanation: 'משקולות שוות, והרחוקה מזרוע ארוכה יותר. לכן הצד הרחוק יורד.',
    },
    {
      stem: 'איזו גלגלת אחת מקטינה את הכוח הדרוש להרמת משא?',
      correct: 'אף אחת. גלגלת אחת קבועה רק משנה כיוון',
      wrongs: ['גלגלת קבועה אחת תמיד חוצה את הכוח', 'גלגלת ניידת אחת משנה כיוון בלבד', 'שתיהן מקטינות את הכוח בחצי'],
      explanation: 'גלגלת קבועה אחת רק משנה את כיוון המשיכה. כדי להקטין כוח צריך גלגלת ניידת או מערכת גלגלות.',
    },
  ];
  const picked = rng.pick(scenarios);
  const opts = makeTextOptions(rng, picked.correct, picked.wrongs);
  return {
    topicId: 'figures',
    difficulty,
    stem: picked.stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: picked.explanation,
  };
}

function rotateOffset(dx: number, dy: number, quarterTurns: number): [number, number] {
  let x = dx;
  let y = dy;
  for (let i = 0; i < quarterTurns; i += 1) {
    const nextX = -y;
    const nextY = x;
    x = nextX;
    y = nextY;
  }
  return [x, y];
}

function generateRotationOddOne(rng: Rng, difficulty: Difficulty): RawQuestion {
  const startTurns = rng.int(0, 3);
  const makeCell = (turns: number, mirrored: boolean): FigureCell => {
    let dot: [number, number] = [0.24, -0.24];
    let mark: [number, number] = [-0.24, 0.24];
    if (mirrored) {
      dot = [-dot[0], dot[1]];
      mark = [-mark[0], mark[1]];
    }
    const [dotX, dotY] = rotateOffset(dot[0], dot[1], turns);
    const [markX, markY] = rotateOffset(mark[0], mark[1], turns);
    return cell([
      shape('square', { fill: 'outline', scale: 0.8 }),
      shape('circle', { fill: 'solid', scale: 0.3, dx: dotX, dy: dotY }),
      shape('triangle', {
        fill: 'solid',
        scale: 0.32,
        dx: markX,
        dy: markY,
        rotation: turns * 90,
      }),
    ]);
  };
  const correctFigure = figure([makeCell(startTurns, true)], 1);
  const wrongs = [0, 1, 2].map((step) =>
    figure([makeCell(startTurns + step, false)], 1),
  );
  const opts = makeFigureOptions(rng, correctFigure, wrongs);
  return {
    topicId: 'figures',
    difficulty,
    stem: 'שלוש צורות הן אותה צורה מסובבת, וצורה אחת היא שיקוף שלה. איזו צורה יוצאת דופן?',
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'סיבוב שומר על סדר הסימנים עם כיוון השעון. בצורה היוצאת דופן הסדר הפוך, ולכן היא שיקוף שאי אפשר לקבל מסיבוב בלבד.',
  };
}

function generateMatrix2x2(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(['circle', 'square', 'triangle', 'star'] as ShapeKind[]);
  const [kindA, kindB] = kinds;
  const fills = rng.shuffle(['solid', 'outline'] as const);
  const cellFor = (kind: ShapeKind, fill: 'solid' | 'outline') =>
    cell([shape(kind, { fill, scale: 0.72 })]);
  const shown = [
    cellFor(kindA, fills[0]),
    cellFor(kindA, fills[1]),
    cellFor(kindB, fills[0]),
    qCell(),
  ];
  const correct = shapeFigure(shape(kindB, { fill: fills[1], scale: 0.72 }));
  const wrongs = [
    shapeFigure(shape(kindB, { fill: fills[0], scale: 0.72 })),
    shapeFigure(shape(kindA, { fill: fills[1], scale: 0.72 })),
    shapeFigure(shape(kindB, { fill: 'hatch', scale: 0.72 })),
  ];
  const opts = makeFigureOptions(rng, correct, wrongs);
  return {
    topicId: 'figures',
    difficulty,
    stem: 'התבוננו במטריצה. איזו צורה משלימה את המשבצת המסומנת?',
    figure: figure(shown, 2, { showGrid: true, cellSize: 84 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'בכל שורה הצורה נשארת והמילוי מתחלף, ובכל טור המילוי נשאר והצורה מתחלפת. לכן חסרה הצורה השנייה במילוי השני.',
  };
}

function generateInnerOuterAnalogy(rng: Rng, difficulty: Difficulty): RawQuestion {
  const kinds = rng.shuffle(['circle', 'square', 'triangle', 'star', 'pentagon', 'diamond'] as ShapeKind[]);
  const [o1, i1, o2, i2] = kinds;
  const pairCell = (outer: ShapeKind, inner: ShapeKind) =>
    cell([
      shape(outer, { fill: 'outline', scale: 0.85 }),
      shape(inner, { fill: 'solid', scale: 0.42 }),
    ]);
  const shown = [
    pairCell(o1, i1),
    pairCell(i1, o1),
    pairCell(o2, i2),
    qCell(),
  ];
  const correct = figure([pairCell(i2, o2)], 1);
  const wrongs = [
    figure([pairCell(o2, i2)], 1),
    figure([pairCell(o1, i1)], 1),
    shapeFigure(shape(i2, { fill: 'solid', scale: 0.72 })),
  ];
  const opts = makeFigureOptions(rng, correct, wrongs);
  return {
    topicId: 'figures',
    difficulty,
    stem: 'התבוננו באנלוגיה הצורנית. איזו צורה משלימה את המשבצת המסומנת?',
    figure: figure(shown, 2, { showGrid: true, cellSize: 84 }),
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: 'בשורה העליונה הצורה הפנימית והחיצונית מתחלפות ביניהן. אותו הדבר קורה בשורה התחתונה, ולכן הפנימית והחיצונית מתחלפות גם שם.',
  };
}

export function generateFigureQuestion(rng: Rng, difficulty: Difficulty): RawQuestion {
  const pool: (() => RawQuestion)[] = [
    () => generateShapeCycle(rng, difficulty),
    () => generateLatinMatrix(rng, difficulty),
    () => generateCounting(rng, difficulty),
    () => generateOddShape(rng, difficulty),
  ];
  if (difficulty >= 2) {
    pool.push(() => generateFillStyleMatrix(rng));
    pool.push(() => generateGrowing(rng, difficulty));
    pool.push(() => generateDotSeries(rng, difficulty));
    pool.push(() => generateNetOpposite(rng, difficulty));
    pool.push(() => generateMatrix2x2(rng, difficulty));
    pool.push(() => generateInnerOuterAnalogy(rng, difficulty));
    pool.push(() => generateTriangleCount(rng, difficulty));
    pool.push(() => generateRotationOddOne(rng, difficulty));
  }
  if (difficulty >= 3) {
    pool.push(() => generateRotation(rng));
    pool.push(() => generateMirror(rng));
    pool.push(() => generatePaperFold(rng));
    pool.push(() => generateCubeCount(rng, difficulty));
    pool.push(() => generateLever(rng, difficulty));
  }
  return rng.pick(pool)();
}

// ---------------------------------------------------------------- analogies

interface Relation {
  name: string;
  pairs: [string, string][];
}

export const RELATIONS: Relation[] = [
  {
    name: 'כיסוי של חלק בגוף',
    pairs: [
      ['יד', 'כפפה'],
      ['רגל', 'נעל'],
      ['ראש', 'כובע'],
      ['עין', 'משקפיים'],
      ['גוף', 'חולצה'],
      ['אצבע', 'טבעת'],
    ],
  },
  {
    name: 'הצעיר של',
    pairs: [
      ['כלב', 'גור'],
      ['חתול', 'חתלתול'],
      ['תרנגולת', 'אפרוח'],
      ['פרה', 'עגל'],
      ['סוס', 'סייח'],
      ['כבשה', 'טלה'],
    ],
  },
  {
    name: 'חלק של',
    pairs: [
      ['גלגל', 'מכונית'],
      ['חלון', 'בית'],
      ['עלה', 'עץ'],
      ['דלת', 'ארון'],
      ['מסך', 'טלפון'],
      ['גלגל', 'אופניים'],
      ['שורש', 'עץ'],
      ['ענף', 'עץ'],
    ],
  },
  {
    name: 'הפך',
    pairs: [
      ['גדול', 'קטן'],
      ['שמח', 'עצוב'],
      ['חם', 'קר'],
      ['ארוך', 'קצר'],
      ['גבוה', 'נמוך'],
      ['מהיר', 'איטי'],
    ],
  },
  {
    name: 'פריט מתוך קטגוריה',
    pairs: [
      ['תפוח', 'פרי'],
      ['כיסא', 'רהיט'],
      ['ורד', 'פרח'],
      ['כלב', 'חיה'],
      ['מכונית', 'כלי תחבורה'],
      ['חולצה', 'בגד'],
    ],
  },
  {
    name: 'כלי של בעל מקצוע',
    pairs: [
      ['סטטוסקופ', 'רופא'],
      ['מברשת', 'צבע'],
      ['מצלמה', 'צלם'],
      ['מחבט', 'טניסאי'],
      ['מטף', 'כבאי'],
      ['סרגל', 'שרטט'],
    ],
  },
  {
    name: 'מקום של פעולה',
    pairs: [
      ['מטבח', 'בישול'],
      ['ספרייה', 'קריאה'],
      ['מגרש', 'משחק'],
      ['בריכה', 'שחייה'],
      ['כיתה', 'לימוד'],
      ['מעבדה', 'ניסוי'],
    ],
  },
  {
    name: 'חומר של מוצר',
    pairs: [
      ['קמח', 'לחם'],
      ['חלב', 'גבינה'],
      ['עץ', 'שולחן'],
      ['צמר', 'סוודר'],
      ['חול', 'זכוכית'],
      ['ברזל', 'מסמר'],
    ],
  },
  {
    name: 'מילה נרדפת',
    pairs: [
      ['מהיר', 'זריז'],
      ['שמח', 'עליז'],
      ['קשה', 'מאתגר'],
      ['גדול', 'ענק'],
      ['קטן', 'זעיר'],
      ['חכם', 'נבון'],
    ],
  },
  {
    name: 'בירת מדינה',
    pairs: [
      ['צרפת', 'פריז'],
      ['יפן', 'טוקיו'],
      ['איטליה', 'רומא'],
      ['ספרד', 'מדריד'],
      ['גרמניה', 'ברלין'],
      ['מצרים', 'קהיר'],
    ],
  },
  {
    name: 'סיבה ותוצאה',
    pairs: [
      ['גשם', 'שלולית'],
      ['חום', 'הזעה'],
      ['קור', 'צמרמורת'],
      ['עייפות', 'שינה'],
      ['מאמץ', 'עייפות'],
      ['רעב', 'אכילה'],
    ],
  },
  {
    name: 'בית של בעל חיים',
    pairs: [
      ['ציפור', 'קן'],
      ['דבורה', 'כוורת'],
      ['כלב', 'מלונה'],
      ['סוס', 'אורווה'],
      ['עכביש', 'רשת'],
      ['נמלה', 'קן נמלים'],
    ],
  },
  {
    name: 'כלי וייעוד',
    pairs: [
      ['מספריים', 'גזירה'],
      ['מגהץ', 'גיהוץ'],
      ['מטאטא', 'ניקוי'],
      ['מפתח', 'פתיחה'],
      ['עט', 'כתיבה'],
      ['מברשת שיניים', 'צחצוח'],
    ],
  },
  {
    name: 'עוצמה',
    pairs: [
      ['לגמוע', 'לשתות'],
      ['לזלול', 'לאכול'],
      ['לצעוק', 'לדבר'],
      ['לדהור', 'לרוץ'],
      ['לחרוק', 'לנשוך'],
    ],
  },
  {
    name: 'מחסור של דבר',
    pairs: [
      ['בצורת', 'גשם'],
      ['יובש', 'מים'],
      ['צמא', 'מים'],
      ['רעב', 'מזון'],
      ['חושך', 'אור'],
    ],
  },
];

function generateAnalogyMissing(rng: Rng, difficulty: Difficulty): RawQuestion {
  const available =
    difficulty === 1 ? RELATIONS.slice(0, 6) : difficulty === 2 ? RELATIONS.slice(0, 9) : RELATIONS;
  const relation = rng.pick(available);
  const [a, b] = rng.pick(relation.pairs);
  const cPair = rng.pick(relation.pairs.filter(([x]) => x !== a));
  const [c, d] = cPair;
  const stem = `${a} : ${b} = ${c} : ?`;
  // Distractors: partner words from other relations (plausible, but wrong).
  const pool: string[] = [];
  for (const other of RELATIONS) {
    if (other.name === relation.name) continue;
    for (const pair of other.pairs) pool.push(pair[1], pair[0]);
  }
  const chosen: string[] = [];
  const shuffledPool = rng.shuffle(pool);
  for (const word of shuffledPool) {
    if (word !== d && word !== a && word !== b && word !== c && !chosen.includes(word)) {
      chosen.push(word);
    }
    if (chosen.length === 3) break;
  }
  const opts = makeTextOptions(rng, d, chosen);
  return {
    topicId: 'verbal',
    difficulty,
    stem,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `הקשר הוא ${relation.name}: ${a} ו־${b} קשורים באותו אופן שבו ${c} קשור ל־${d}.`,
    relationLabel: relation.name,
  };
}

function generateAnalogyPair(rng: Rng, difficulty: Difficulty): RawQuestion {
  const available =
    difficulty === 1 ? RELATIONS.slice(0, 6) : difficulty === 2 ? RELATIONS.slice(0, 9) : RELATIONS;
  const relation = rng.pick(available);
  const [a, b] = rng.pick(relation.pairs);
  const correctPair = rng.pick(relation.pairs.filter(([x]) => x !== a));
  const correctText = `${correctPair[0]} : ${correctPair[1]}`;
  const pool: string[] = [];
  for (const other of RELATIONS) {
    if (other.name === relation.name) continue;
    for (const pair of other.pairs) pool.push(`${pair[0]} : ${pair[1]}`);
  }
  const shuffledPool = rng.shuffle(pool);
  const chosen: string[] = [];
  for (const candidate of shuffledPool) {
    if (candidate !== correctText && !chosen.includes(candidate)) chosen.push(candidate);
    if (chosen.length === 3) break;
  }
  const opts = makeTextOptions(rng, correctText, chosen);
  return {
    topicId: 'verbal',
    difficulty,
    stem: `אנלוגיה: ${a} : ${b} — איזו תשובה מקיימת אותו קשר?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `הקשר הוא ${relation.name}: ${a} קשור ל־${b} באותו אופן שבו ${correctPair[0]} קשור ל־${correctPair[1]}.`,
    relationLabel: relation.name,
  };
}

export const WORD_CATEGORIES: [string, string[]][] = [
  ['פירות', ['תפוח', 'בננה', 'אגס', 'תפוז', 'ענבים', 'אפרסק']],
  ['ירקות', ['מלפפון', 'עגבנייה', 'גזר', 'בצל', 'חסה', 'פלפל']],
  ['חיות', ['כלב', 'חתול', 'סוס', 'פרה', 'כבשה', 'עז']],
  ['עופות', ['יונה', 'דרור', 'עורב', 'ברווז', 'תרנגולת', 'נץ']],
  ['כלי תחבורה', ['אוטובוס', 'רכבת', 'מטוס', 'ספינה', 'אופניים', 'משאית']],
  ['כלי עבודה', ['פטיש', 'מברג', 'מסור', 'מפתח', 'פלס', 'מקדחה']],
  ['צבעים', ['אדום', 'כחול', 'ירוק', 'צהוב', 'סגול', 'כתום']],
  ['מקצועות', ['רופא', 'מורה', 'נגר', 'חייל', 'שופט', 'דייג']],
];

function generateOddWord(rng: Rng, difficulty: Difficulty): RawQuestion {
  const [categoryName, words] = rng.pick(WORD_CATEGORIES);
  const inGroup = rng.shuffle(words).slice(0, 3);
  const otherCategories = WORD_CATEGORIES.filter(([name]) => name !== categoryName);
  const outsider = rng.pick(rng.pick(otherCategories)[1]);
  const opts = makeTextOptions(rng, outsider, inGroup);
  return {
    topicId: 'verbal',
    difficulty,
    stem: 'איזו מילה יוצאת דופן?',
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `שלוש מילים הן ${categoryName}, והמילה ${outsider} אינה שייכת להן.`,
    relationLabel: 'מילה יוצאת דופן',
  };
}

export const SYNONYM_PAIRS: [string, string][] = [
  ['מהיר', 'זריז'],
  ['שמח', 'עליז'],
  ['חכם', 'נבון'],
  ['גדול', 'ענק'],
  ['קטן', 'זעיר'],
  ['קשה', 'מאתגר'],
  ['יפה', 'נאה'],
  ['עצוב', 'נוגה'],
  ['התחיל', 'פתח'],
  ['סיים', 'השלים'],
];

export const ANTONYM_PAIRS: [string, string][] = [
  ['חם', 'קר'],
  ['גדול', 'קטן'],
  ['שמח', 'עצוב'],
  ['קל', 'כבד'],
  ['מהיר', 'איטי'],
  ['גבוה', 'נמוך'],
  ['פתוח', 'סגור'],
  ['חזק', 'חלש'],
  ['בהיר', 'חשוך'],
  ['רווח', 'הפסד'],
];

function generateVocab(rng: Rng, difficulty: Difficulty): RawQuestion {
  const synonym = difficulty === 1 ? true : rng.chance(0.5);
  const pairs = synonym ? SYNONYM_PAIRS : ANTONYM_PAIRS;
  const [word, answer] = rng.pick(pairs);
  const pool = pairs.map((p) => p[1]).filter((w) => w !== answer);
  const pool2 = SYNONYM_PAIRS.concat(ANTONYM_PAIRS).map((p) => p[1]);
  const distractors = rng
    .shuffle([...pool, ...pool2])
    .filter((w, i, arr) => arr.indexOf(w) === i && w !== answer)
    .slice(0, 3);
  const opts = makeTextOptions(rng, answer, distractors);
  return {
    topicId: 'verbal',
    difficulty,
    stem: synonym ? `מהי המילה הנרדפת ל־${word}?` : `מהי המילה ההפוכה ל־${word}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: synonym
      ? `המילה ${answer} היא נרדפת ל־${word}, כלומר משמעותה דומה.`
      : `המילה ${answer} היא ההפך מ־${word}, כלומר משמעותה מנוגדת.`,
    relationLabel: synonym ? 'מילה נרדפת' : 'מילה הפוכה',
  };
}

// §54 gifted verbal pool: extra pairs used ONLY by the מבחן מחוננים
// library (generateVerbalGifted in textGenerators.ts). Defined here so
// the solver can merge them; the pre-existing generators never read
// them, so the existing bank generation sequence is unchanged.
export const GIFTED_SYNONYM_PAIRS: [string, string][] = [
  ['נחמד', 'חביב'],
  ['רחב', 'מרווח'],
  ['שקט', 'דממה'],
  ['אמיץ', 'נועז'],
  ['זהיר', 'נזהר'],
  ['עשיר', 'אמיד'],
  ['חרוץ', 'שקדן'],
  ['מהימן', 'אמין'],
  ['זמין', 'נגיש'],
  ['מוכר', 'ידוע'],
  ['סתום', 'אטום'],
  ['גלוי', 'חשוף'],
];

export const GIFTED_ANTONYM_PAIRS: [string, string][] = [
  ['אור', 'חושך'],
  ['יבש', 'רטוב'],
  ['מלא', 'ריק'],
  ['קרוב', 'רחוק'],
  ['מוקדם', 'מאוחר'],
  ['עמוק', 'רדוד'],
  ['נכנס', 'יצא'],
  ['זוכר', 'שוכח'],
  ['מקבל', 'נותן'],
  ['בונה', 'הורס'],
  ['עולה', 'יורד'],
  ['שומר', 'זורק'],
];

export const GIFTED_IDIOM_PAIRS: [string, string, string[]][] = [
  ['שם את הדברים על השולחן', 'אמר את הדברים בגלוי ובישר', ['הסתיר את הדברים', 'כתב מכתב ארוך', 'שינה את הנושא']],
  ['בין השורות', 'ברמז נסתר בין הדברים', ['בסוף השורה האחרונה', 'בקול רם וברור', 'רק לפי הכותרת']],
  ['שם את נפשו בכפו', 'סיכן את עצמו מאוד', ['נזהר מאוד', 'נח בבית', 'הסתתר היטב']],
  ['ידו על התחתונה', 'מצבו גרוע משל יריבו', ['הוא המנצח', 'הוא בראש הטבלה', 'הכול כשורה אצלו']],
  ['הכה על חטא', 'הודה בטעותו והצטער עליה', ['הכחיש את הטעות', 'חזר שוב על הטעות', 'לא שם לב כלל']],
  ['בא בדברים עם', 'דיבר עם והגיע להסכמה', ['רב בקול', 'התעלם לגמרי', 'כתב מכתב תלונה']],
  ['עמד על שלו', 'התעקש על דעתו ולא ויתר', ['ויתר מיד', 'הסכים לכל דבר', 'ברח מן הוויכוח']],
  ['הרים את הכפפה', 'נענה לאתגר והתחיל לפעול', ['ויתר על האתגר', 'ברח מן המשימה', 'חיכה לאחרים']],
  ['שם לב לדקויות', 'הבחין בפרטים הקטנים', ['התעלם מהפרטים', 'ראה רק את התמונה הגדולה', 'לא ידע לקרוא']],
  ['הדבר נפל עליו כרעם', 'הופתע פתאום מדבר מפתיע', ['הדבר שמח אותו', 'הוא ציפה לכך', 'הדבר לא נגע לו']],
];

export const IDIOM_PAIRS: [string, string, string[]][] = [
  ['יצא שכרו בהפסדו', 'הפסיד יותר ממה שהרוויח', ['הרוויח הרבה כסף', 'ניצח בתחרות', 'חסך את כל כספו']],
  ['פה אחד', 'בהסכמה מלאה של כולם', ['בקול רם', 'אחד אחרי השני', 'בלי לדבר כלל']],
  ['הרים ידיים', 'ויתר ונכנע', ['התחיל לעבוד קשה', 'ניצח את היריב', 'ביקש עזרה']],
  ['שבר את הראש', 'חשב קשות במשך זמן רב', ['נרדם מיד', 'שכח את השאלה', 'ויתר על הניסיון']],
  ['נתן את דעתו', 'שם לב והתרכז בדבר', ['הסיט את מבטו', 'שכח מיד', 'התעלם לגמרי']],
  ['בא על סיפוקו', 'קיבל את מה שרצה', ['נותר מאוכזב', 'חיפש עוד', 'לא קיבל דבר']],
  ['עמד בדיבורו', 'קיים את הבטחתו', ['שינה את דעתו', 'שכח את ההבטחה', 'התחרט מיד']],
  ['לקח ללב', 'נפגע והתרגש מן הדברים', ['לא התרגש כלל', 'שכח מיד', 'צחק בקול']],
];

function generateIdiom(rng: Rng, difficulty: Difficulty): RawQuestion {
  const [idiom, meaning, wrongs] = rng.pick(IDIOM_PAIRS);
  const opts = makeTextOptions(rng, meaning, wrongs);
  return {
    topicId: 'verbal',
    difficulty,
    stem: `מהי משמעות הביטוי "${idiom}"?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `הביטוי "${idiom}" פירושו: ${meaning}.`,
    relationLabel: 'משמעות ביטוי',
  };
}

export function generateAnalogy(rng: Rng, difficulty: Difficulty): RawQuestion {
  return rng.chance(0.5)
    ? generateAnalogyPair(rng, difficulty)
    : generateAnalogyMissing(rng, difficulty);
}

export function generateVerbal(rng: Rng, difficulty: Difficulty): RawQuestion {
  const roll = rng.next();
  if (roll < 0.5) return generateAnalogy(rng, difficulty);
  if (roll < 0.75) {
    return rng.chance(0.4) ? generateIdiom(rng, difficulty) : generateVocab(rng, difficulty);
  }
  return generateOddWord(rng, difficulty);
}

interface QuantifierScenario {
  premises: string;
  correct: string;
  wrongs: string[];
  explanation: string;
}

const QUANTIFIER_SCENARIOS: QuantifierScenario[] = [
  {
    premises: 'כל המשולשים הם צורות. כל הריבועים אינם משולשים.',
    correct: 'חלק מהצורות אינן ריבועים',
    wrongs: ['כל הצורות הן משולשים', 'כל הריבועים הם צורות', 'חלק מהמשולשים הם ריבועים'],
    explanation: 'המשולשים הם צורות, אך לפי הנתון השני הם אינם ריבועים. לכן יש צורות שאינן ריבועים.',
  },
  {
    premises: 'חלק מהספרים שעל השולחן הם בעלי כריכה אדומה. כל הספרים בעלי הכריכה האדומה הם ספרי מדע.',
    correct: 'חלק מספרי המדע הם על השולחן',
    wrongs: ['כל ספרי המדע הם על השולחן', 'כל הספרים על השולחן הם ספרי מדע', 'אין ספרי מדע על השולחן'],
    explanation: 'אותם ספרים בעלי כריכה אדומה שעל השולחן הם ספרי מדע שעל השולחן, ולכן לפחות חלק מספרי המדע על השולחן.',
  },
  {
    premises: 'רק מי שלמד היטב התקבל לקבוצה. דני התקבל לקבוצה.',
    correct: 'דני למד היטב',
    wrongs: ['דני לא למד היטב', 'כל מי שלמד היטב התקבל בוודאות', 'אין לדעת אם דני למד'],
    explanation: 'המילה רק אומרת שהתקבלות מחייבת לימוד היטב. כיון שדני התקבל, בהכרח הוא למד היטב.',
  },
  {
    premises: 'כל הספרנים קוראים ספרים. מרים קוראת ספרים.',
    correct: 'לא ניתן להסיק בוודאות שמרים ספרנית',
    wrongs: ['מרים היא ספרנית', 'מרים אינה ספרנית כלל', 'כל מי שקורא הוא ספרן'],
    explanation: 'הנתונים אומרים שכל ספרן קורא, אך לא שכל מי שקורא הוא ספרן. לכן אי אפשר להסיק זאת בוודאות.',
  },
  {
    premises: 'כל העכברים הם חיות. חלק מהחיות הן חתולים.',
    correct: 'לא ניתן להסיק בוודאות שעכבר כלשהו הוא חתול',
    wrongs: ['חלק מהעכברים הם חתולים', 'כל החתולים הם עכברים', 'אין חתולים שהם חיות'],
    explanation: 'הנתונים אינם מקשרים בין עכברים לחתולים, ולכן לא ניתן להסיק קשר ביניהם בוודאות.',
  },
];

function generateQuantifierLogic(rng: Rng, difficulty: Difficulty): RawQuestion {
  const scenario = rng.pick(QUANTIFIER_SCENARIOS);
  const opts = makeTextOptions(rng, scenario.correct, scenario.wrongs);
  return {
    topicId: 'logic',
    difficulty,
    stem: `${scenario.premises} איזו מסקנה נכונה בהכרח?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: scenario.explanation,
  };
}

// ---------------------------------------------------------------- logic (bonus)

const NAMES_M = ['דני', 'יוסי', 'אורי', 'נועם', 'איתי', 'רון'];
const NAMES_F = ['דנה', 'יעל', 'מאיה', 'נועה', 'שירה', 'תמר'];

export function generateLogic(rng: Rng, difficulty: Difficulty): RawQuestion {
  if (difficulty >= 2 && rng.chance(0.45)) {
    return generateQuantifierLogic(rng, difficulty);
  }
  const useF = rng.chance(0.5);
  const pool = useF ? NAMES_F : NAMES_M;
  const names = rng.shuffle(pool).slice(0, 4);
  const tallerWord = useF ? 'גבוהה' : 'גבוה';
  const shorterWord = useF ? 'נמוכה' : 'נמוך';
  // Build a strict ascending height order.
  const order = rng.shuffle(names);
  // Statements: each adjacent pair. At higher difficulties the clues are
  // shuffled and some are phrased from the shorter side.
  const statements: string[] = [];
  for (let i = 0; i < order.length - 1; i += 1) {
    const low = order[i];
    const high = order[i + 1];
    if (difficulty >= 2 && rng.chance(0.45)) {
      statements.push(`${low} ${shorterWord} מ־${high}`);
    } else {
      statements.push(`${high} ${tallerWord} מ־${low}`);
    }
  }
  if (difficulty === 3) {
    statements.push(`${order[3]} ${tallerWord} מ־${order[0]}`);
  }
  const orderedStatements = difficulty >= 2 ? rng.shuffle(statements) : statements;
  const askTallest = rng.chance(0.5);
  const correct = askTallest ? order[order.length - 1] : order[0];
  const wrong = names.filter((n) => n !== correct);
  const opts = makeTextOptions(rng, correct, wrong);
  return {
    topicId: 'logic',
    difficulty,
    stem: `${orderedStatements.join(', ')}. מי ${askTallest ? 'הגבוה מכולם' : 'הנמוך מכולם'}?`,
    options: opts.options,
    correctIndex: opts.correctIndex,
    explanation: `לפי הסדר ניתן להסיק ש${correct} ${askTallest ? 'הגבוה' : 'הנמוך'} מכולם.`,
  };
}
