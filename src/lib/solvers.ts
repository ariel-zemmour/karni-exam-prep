import {
  ANTONYM_PAIRS,
  GIFTED_ANTONYM_PAIRS,
  GIFTED_IDIOM_PAIRS,
  GIFTED_SYNONYM_PAIRS,
  IDIOM_PAIRS,
  RELATIONS,
  SYNONYM_PAIRS,
  WORD_CATEGORIES,
} from './generators';
import type { FigureCell, FigureSpec, Passage, Question, Shape, ShapeKind } from '../types';
import { lookupEnglish } from './englishBank';

/**
 * Independent answer solvers (§18). Every solver recomputes the correct
 * option(s) from the question itself — the figure data, the stem numbers,
 * or the stored word tables — never from the marked key. The audit
 * (src/lib/audit.ts) runs these over every question; a question ships
 * only when the solver's valid set is exactly the marked answer.
 */

// ------------------------------------------------------------------ Fraction

function gcdNum(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Exact rational with denominator > 0, always reduced. */
export class Fraction {
  constructor(
    public readonly num: number,
    public readonly den: number = 1,
  ) {
    const g = gcdNum(num, den) || 1;
    let n = num / g;
    let d = den / g;
    if (d < 0) {
      d = -d;
      n = -n;
    }
    this.num = n === 0 ? 0 : n;
    this.den = d;
  }

  static from(value: number): Fraction {
    if (Number.isInteger(value)) return new Fraction(value, 1);
    // Go through the decimal string so 0.1-style generator values stay exact-ish.
    return Fraction.parse(String(value)) ?? new Fraction(Math.round(value), 1);
  }

  static parse(text: string): Fraction | null {
    const t = text.trim().replace(',', '.');
    const frac = t.match(/^(-?\d+)\s*\/\s*(\d+)$/);
    if (frac) {
      const den = Number(frac[2]);
      if (den === 0) return null;
      return new Fraction(Number(frac[1]), den);
    }
    const dec = t.match(/^(-?)(\d+)(?:\.(\d+))?$/);
    if (!dec) return null;
    const sign = dec[1] === '-' ? -1 : 1;
    const whole = Number(dec[2]);
    const fracDigits = dec[3] ?? '';
    if (!fracDigits) return new Fraction(sign * whole, 1);
    const den = 10 ** fracDigits.length;
    return new Fraction(sign * (whole * den + Number(fracDigits)), den);
  }

  add(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  sub(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  mul(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  div(other: Fraction): Fraction {
    if (other.num === 0) throw new Error('division by zero');
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  neg(): Fraction {
    return new Fraction(-this.num, this.den);
  }

  pow(exp: number): Fraction {
    if (exp < 0) return new Fraction(this.den, this.num).pow(-exp);
    let result = new Fraction(1, 1);
    for (let i = 0; i < exp; i += 1) result = result.mul(this);
    return result;
  }

  equals(other: Fraction): boolean {
    return this.num === other.num && this.den === other.den;
  }

  approxEquals(other: Fraction, eps = 1e-9): boolean {
    const diff = Math.abs(this.toNumber() - other.toNumber());
    return diff <= eps * Math.max(1, Math.abs(this.toNumber()), Math.abs(other.toNumber()));
  }

  isZero(): boolean {
    return this.num === 0;
  }

  toNumber(): number {
    return this.num / this.den;
  }

  toString(): string {
    return this.den === 1 ? String(this.num) : `${this.num}/${this.den}`;
  }
}

function parseOptionFraction(text: string | undefined): Fraction | null {
  if (text === undefined) return null;
  const cleaned = text.trim().replace(/%$/, '').replace(/־/g, '-');
  return Fraction.parse(cleaned);
}

function numericValidIndices(
  options: Question['options'],
  expected: Fraction,
): number[] {
  const out: number[] = [];
  options.forEach((option, index) => {
    const value = parseOptionFraction(option.text);
    if (value && value.approxEquals(expected)) out.push(index);
  });
  return out;
}

// ------------------------------------------------------- expression evaluator

type Token =
  | { type: 'num'; value: Fraction }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeExpression(expr: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    if (/\d/.test(ch)) {
      const match = expr.slice(i).match(/^\d+(?:\.\d+)?/);
      if (!match) return null;
      const value = Fraction.parse(match[0]);
      if (!value) return null;
      tokens.push({ type: 'num', value });
      i += match[0].length;
      continue;
    }
    return null;
  }
  return tokens;
}

/** Evaluate a small arithmetic expression exactly (numbers, + − × ÷, parentheses, powers). */
export function evalExpression(rawExpr: string): Fraction | null {
  const expr = rawExpr
    .replace(/[×*]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
  const tokenized = tokenizeExpression(expr);
  if (!tokenized || tokenized.length === 0) return null;
  const tokens: Token[] = tokenized;
  let pos = 0;

  function peek(): Token | undefined {
    return tokens[pos];
  }
  function parseExpr(): Fraction | null {
    let left = parseTerm();
    if (!left) return null;
    for (;;) {
      const tok = peek();
      if (!tok || tok.type !== 'op' || (tok.value !== '+' && tok.value !== '-')) return left;
      pos += 1;
      const right = parseTerm();
      if (!right) return null;
      left = tok.value === '+' ? left.add(right) : left.sub(right);
    }
  }
  function parseTerm(): Fraction | null {
    let left = parseFactor();
    if (!left) return null;
    for (;;) {
      const tok = peek();
      if (!tok || tok.type !== 'op' || (tok.value !== '*' && tok.value !== '/')) return left;
      pos += 1;
      const right = parseFactor();
      if (!right) return null;
      try {
        left = tok.value === '*' ? left.mul(right) : left.div(right);
      } catch {
        return null;
      }
    }
  }
  function parseFactor(): Fraction | null {
    const tok = peek();
    if (tok && tok.type === 'op' && tok.value === '-') {
      pos += 1;
      const inner = parseFactor();
      return inner ? inner.neg() : null;
    }
    let base = parsePrimary();
    if (!base) return null;
    const power = peek();
    if (power && power.type === 'op' && power.value === '^') {
      pos += 1;
      const expTok = peek();
      if (!expTok || expTok.type !== 'num' || expTok.value.den !== 1) return null;
      pos += 1;
      base = base.pow(expTok.value.num);
    }
    return base;
  }
  function parsePrimary(): Fraction | null {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      pos += 1;
      return tok.value;
    }
    if (tok.type === 'lparen') {
      pos += 1;
      const inner = parseExpr();
      const closing = peek();
      if (!closing || closing.type !== 'rparen') return null;
      pos += 1;
      return inner;
    }
    return null;
  }

  const result = parseExpr();
  if (!result || pos !== tokens.length) return null;
  return result;
}

// ------------------------------------------------------------------ utilities

function intsIn(text: string): number[] {
  return (text.match(/-?\d+(?:\.\d+)?/g) ?? []).map((s) => Number(s));
}

function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().replace(/־/g, '-');
}

export interface SolverResult {
  solver: string;
  validIndices: number[];
  /** For explanation checks: the computed numeric answer, when applicable. */
  expectedFraction?: Fraction;
  /** For explanation checks: the computed answer name/text, when applicable. */
  expectedName?: string;
  /** §25: the stem's conditions admit more than one asked value. */
  underspecified?: boolean;
  possibleValues?: string[];
  /** §31.5: suggested repair shown in the repair queue. */
  suggestion?: string;
}

// ------------------------------------------------------------------- figures

const SHAPE_NAME_ONE: Record<string, string> = {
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

const FILL_NAME: Record<string, string> = {
  solid: 'מלא',
  outline: 'לבן',
  hatch: 'מקווקו',
  dots: 'מנוקד',
  cross: 'מוצלב',
};

function optCell(option: Question['options'][number]): FigureCell | null {
  return option.figure?.cells?.[0] ?? null;
}

function singleShapeOf(cell: FigureCell | null): Shape | null {
  if (!cell || cell.question || cell.shapes.length !== 1) return null;
  return cell.shapes[0];
}

function questionCellIndex(figure: FigureSpec): number {
  return figure.cells.findIndex((c) => c.question);
}

function solveLatinMatrix(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure || figure.rows !== 3 || figure.cols !== 3) return null;
  const missing = questionCellIndex(figure);
  if (missing < 0) return null;
  const row = Math.floor(missing / 3);
  const col = missing % 3;
  const kindAt = (r: number, c: number): ShapeKind | null => {
    const shape = singleShapeOf(figure.cells[r * 3 + c]);
    return shape?.kind ?? null;
  };
  const universe = new Set<ShapeKind>();
  for (let r = 0; r < 3; r += 1) {
    const rowKinds = [0, 1, 2].map((c) => kindAt(r, c));
    if (rowKinds.every(Boolean)) rowKinds.forEach((k) => universe.add(k as ShapeKind));
  }
  if (universe.size !== 3) return null;
  const inRow = new Set([0, 1, 2].map((c) => kindAt(row, c)).filter(Boolean));
  const inCol = new Set([0, 1, 2].map((r) => kindAt(r, col)).filter(Boolean));
  const required = [...universe].filter((k) => !inRow.has(k) && !inCol.has(k));
  if (required.length !== 1) return null;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const shape = singleShapeOf(optCell(option));
    if (shape && shape.kind === required[0]) validIndices.push(index);
  });
  return {
    solver: 'figural-latin-matrix',
    validIndices,
    expectedName: SHAPE_NAME_ONE[required[0]],
  };
}

function solveFillMatrix(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure || figure.rows !== 3 || figure.cols !== 3) return null;
  const missing = questionCellIndex(figure);
  if (missing < 0) return null;
  const row = Math.floor(missing / 3);
  const col = missing % 3;
  const fillAt = (r: number, c: number): string | null => {
    const shape = singleShapeOf(figure.cells[r * 3 + c]);
    return shape?.fill ?? null;
  };
  const kinds = new Set(
    figure.cells.map((c) => singleShapeOf(c)?.kind).filter(Boolean),
  );
  if (kinds.size !== 1) return null;
  const universe = new Set<string>();
  for (let r = 0; r < 3; r += 1) {
    const fills = [0, 1, 2].map((c) => fillAt(r, c));
    if (fills.every(Boolean)) fills.forEach((f) => universe.add(f as string));
  }
  if (universe.size !== 3) return null;
  const inRow = new Set([0, 1, 2].map((c) => fillAt(row, c)).filter(Boolean));
  const inCol = new Set([0, 1, 2].map((r) => fillAt(r, col)).filter(Boolean));
  const required = [...universe].filter((f) => !inRow.has(f) && !inCol.has(f));
  if (required.length !== 1) return null;
  const kind = [...kinds][0];
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const shape = singleShapeOf(optCell(option));
    if (shape && shape.kind === kind && (shape.fill ?? 'solid') === required[0]) {
      validIndices.push(index);
    }
  });
  return {
    solver: 'figural-fill-matrix',
    validIndices,
    expectedName: FILL_NAME[required[0]],
  };
}

function solveShapeCycle(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure) return null;
  const missing = questionCellIndex(figure);
  if (missing < 0) return null;
  const kinds = figure.cells.map((c) => singleShapeOf(c)?.kind ?? null);
  const candidates = new Set<ShapeKind>();
  for (let period = 1; period <= 3; period += 1) {
    let consistent = true;
    for (let i = 0; i < kinds.length; i += 1) {
      if (kinds[i] && kinds[i % period] && kinds[i] !== kinds[i % period]) consistent = false;
    }
    if (consistent && kinds[missing % period]) candidates.add(kinds[missing % period] as ShapeKind);
  }
  if (candidates.size === 0) return null;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const shape = singleShapeOf(optCell(option));
    if (shape && candidates.has(shape.kind)) validIndices.push(index);
  });
  return {
    solver: 'figural-shape-cycle',
    validIndices,
  };
}

const MANY_TO_KIND: Record<string, ShapeKind> = {
  עיגולים: 'circle',
  ריבועים: 'square',
  משולשים: 'triangle',
  כוכבים: 'star',
  מעוינים: 'diamond',
  מחומשים: 'pentagon',
};

function solveCounting(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure) return null;
  const match = question.stem.match(/כמה (\S+) יש בציור/);
  if (!match) return null;
  const kind = MANY_TO_KIND[match[1]];
  if (!kind) return null;
  let count = 0;
  for (const cell of figure.cells) {
    for (const shape of cell.shapes) if (shape.kind === kind) count += 1;
  }
  return {
    solver: 'figural-counting',
    validIndices: numericValidIndices(question.options, new Fraction(count, 1)),
    expectedFraction: new Fraction(count, 1),
  };
}

function solveOddShape(question: Question): SolverResult | null {
  const sigs = question.options.map((o) => JSON.stringify(o.figure ?? o.text));
  if (sigs.some((s) => s === undefined)) return null;
  const counts = new Map<string, number>();
  for (const sig of sigs) counts.set(sig, (counts.get(sig) ?? 0) + 1);
  const majority = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!majority || majority[1] !== 3) return null;
  const validIndices = sigs
    .map((sig, index) => (sig !== majority[0] ? index : -1))
    .filter((i) => i >= 0);
  return { solver: 'figural-odd-one', validIndices };
}

function cornerOfCell(cell: FigureCell): number | null {
  const dot = cell.shapes.find(
    (s) => s.kind === 'circle' && Math.abs((s.scale ?? 0) - 0.3) < 0.05,
  );
  const small = dot ?? cell.shapes.find((s) => s.kind === 'circle');
  if (!small || small.dx === undefined || small.dy === undefined) return null;
  const right = (small.dx ?? 0) > 0;
  const down = (small.dy ?? 0) > 0;
  if (right && !down) return 0;
  if (right && down) return 1;
  if (!right && down) return 2;
  return 3;
}

function solveRotationOrMirror(question: Question): SolverResult | null {
  const figure = question.figure;
  const isRotation = question.stem.includes('סיבוב של רבע סיבוב');
  const isMirror = question.stem.includes('שיקוף במראה אנכית');
  if (!figure || (!isRotation && !isMirror) || figure.cells.length !== 1) return null;
  const start = cornerOfCell(figure.cells[0]);
  if (start === null) return null;
  const mirrorMap: Record<number, number> = { 0: 3, 1: 2, 2: 1, 3: 0 };
  const expected = isRotation ? (start + 1) % 4 : mirrorMap[start];
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const cell = optCell(option);
    if (cell && cornerOfCell(cell) === expected) validIndices.push(index);
  });
  return { solver: isRotation ? 'figural-rotation' : 'figural-mirror', validIndices };
}

function solveGrowing(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure) return null;
  const missing = questionCellIndex(figure);
  if (missing < 0) return null;
  const known = figure.cells
    .map((c, i) => ({ shape: singleShapeOf(c), i }))
    .filter((e) => e.shape && e.i !== missing);
  if (known.length < 2) return null;
  const scales = known.map((e) => e.shape?.scale ?? 0);
  const diffs = scales.slice(1).map((s, i) => s - scales[i]);
  if (!diffs.every((d) => Math.abs(d - diffs[0]) < 0.011)) return null;
  const expectedScale = scales[scales.length - 1] + diffs[0];
  const kind = known[0].shape?.kind;
  const fill = known[0].shape?.fill;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const shape = singleShapeOf(optCell(option));
    if (
      shape &&
      shape.kind === kind &&
      shape.fill === fill &&
      Math.abs((shape.scale ?? 0) - expectedScale) < 0.011
    ) {
      validIndices.push(index);
    }
  });
  return { solver: 'figural-growing', validIndices };
}

const DOT_POSITIONS: [number, number][] = [
  [0, -0.3],
  [0.28, -0.18],
  [0.28, 0.18],
  [0, 0.3],
  [-0.28, 0.18],
  [-0.28, -0.18],
];

const SIDES_OF: Record<string, number> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
};
const KIND_OF_SIDES: Record<number, ShapeKind> = {
  3: 'triangle',
  4: 'square',
  5: 'pentagon',
  6: 'hexagon',
};

function dotIndexOf(shape: Shape): number | null {
  let best = -1;
  let bestDist = Infinity;
  DOT_POSITIONS.forEach(([dx, dy], index) => {
    const dist = Math.hypot((shape.dx ?? 0) - dx, (shape.dy ?? 0) - dy);
    if (dist < bestDist) {
      bestDist = dist;
      best = index;
    }
  });
  return bestDist < 0.05 ? best : null;
}

function solveDotSeries(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure) return null;
  const missing = questionCellIndex(figure);
  if (missing < 0) return null;
  const known: { sides: number; dot: number; fill?: string }[] = [];
  for (let i = 0; i < figure.cells.length; i += 1) {
    if (i === missing) continue;
    const cell = figure.cells[i];
    const big = cell.shapes.find((s) => s.kind !== 'circle');
    const dot = cell.shapes.find((s) => s.kind === 'circle');
    if (!big || !dot) return null;
    const sides = SIDES_OF[big.kind];
    const dotIndex = dotIndexOf(dot);
    if (sides === undefined || dotIndex === null) return null;
    known.push({ sides, dot: dotIndex, fill: big.fill });
  }
  if (known.length < 2) return null;
  const lastSides = known[known.length - 1].sides;
  const nextSides = lastSides + 1 > 6 ? 3 : lastSides + 1;
  const nextKind = KIND_OF_SIDES[nextSides];
  const nextDot = (known[known.length - 1].dot + 1) % DOT_POSITIONS.length;
  const fill = known[0].fill;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const cell = optCell(option);
    if (!cell) return;
    const big = cell.shapes.find((s) => s.kind !== 'circle');
    const dot = cell.shapes.find((s) => s.kind === 'circle');
    if (big && dot && big.kind === nextKind && big.fill === fill && dotIndexOf(dot) === nextDot) {
      validIndices.push(index);
    }
  });
  return { solver: 'figural-dot-series', validIndices };
}

function solvePaperFold(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure || figure.cells.length !== 1) return null;
  const dot = figure.cells[0].shapes.find((s) => s.kind === 'circle');
  if (!dot || dot.dx === undefined || dot.dy === undefined) return null;
  const ax = Math.abs(dot.dx);
  const ay = Math.abs(dot.dy);
  const expectedSet = new Set(
    [ax, -ax].flatMap((x) => [ay, -ay].map((y) => `${x.toFixed(3)},${y.toFixed(3)}`)),
  );
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const grid = option.figure;
    if (!grid || grid.cells.length !== 4) return;
    const offsets = new Set<string>();
    let ok = true;
    for (const cell of grid.cells) {
      const cellDot = cell.shapes.find((s) => s.kind === 'circle');
      if (!cellDot || cellDot.dx === undefined || cellDot.dy === undefined) {
        ok = false;
        break;
      }
      offsets.add(`${cellDot.dx.toFixed(3)},${cellDot.dy.toFixed(3)}`);
    }
    if (ok && offsets.size === expectedSet.size && [...expectedSet].every((v) => offsets.has(v))) {
      validIndices.push(index);
    }
  });
  return { solver: 'figural-paper-fold', validIndices };
}

type Vec3 = [number, number, number];

function solveNetOpposite(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure) return null;
  const nameMap: Record<string, ShapeKind> = {
    העיגול: 'circle',
    הריבוע: 'square',
    המשולש: 'triangle',
    הכוכב: 'star',
    המחומש: 'pentagon',
    המעוין: 'diamond',
  };
  let asked: ShapeKind | null = null;
  for (const [name, kind] of Object.entries(nameMap)) {
    if (question.stem.includes(name)) asked = kind;
  }
  if (!asked) return null;
  const cols = figure.cols;
  const kindAt = new Map<number, ShapeKind>();
  figure.cells.forEach((cell, index) => {
    const shape = singleShapeOf(cell);
    if (shape) kindAt.set(index, shape.kind);
  });
  // Roll a cube over the net: track each face's outward normal.
  interface Frame {
    n: Vec3;
    r: Vec3;
    u: Vec3;
  }
  const neg = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]];
  const frames = new Map<number, Frame>();
  const start = [...kindAt.keys()][0];
  frames.set(start, { n: [0, 0, 1], r: [1, 0, 0], u: [0, 1, 0] });
  const queue = [start];
  while (queue.length > 0) {
    const index = queue.shift() as number;
    const frame = frames.get(index) as Frame;
    const row = Math.floor(index / cols);
    const col = index % cols;
    const neighbors: { to: number; next: Frame }[] = [
      { to: index + 1, next: { n: frame.r, r: neg(frame.n), u: frame.u } }, // east
      { to: index - 1, next: { n: neg(frame.r), r: frame.n, u: frame.u } }, // west
      { to: index - cols, next: { n: frame.u, r: frame.r, u: neg(frame.n) } }, // north
      { to: index + cols, next: { n: neg(frame.u), r: frame.r, u: frame.n } }, // south
    ];
    for (const { to, next } of neighbors) {
      const toRow = Math.floor(to / cols);
      const toCol = to % cols;
      if (toCol < 0 || toCol >= cols || to < 0 || to >= figure.cells.length) continue;
      if (Math.abs(toRow - row) + Math.abs(toCol - col) !== 1) continue;
      if (!kindAt.has(to) || frames.has(to)) continue;
      frames.set(to, next);
      queue.push(to);
    }
  }
  let askedNormal: Vec3 | null = null;
  let oppositeKind: ShapeKind | null = null;
  for (const [index, kind] of kindAt) {
    if (kind === asked) askedNormal = frames.get(index)?.n ?? null;
  }
  if (!askedNormal) return null;
  for (const [index, kind] of kindAt) {
    const normal = frames.get(index)?.n;
    if (normal && normal.every((v, i) => v === -askedNormal?.[i])) oppositeKind = kind;
  }
  if (!oppositeKind) return null;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const shape = singleShapeOf(optCell(option));
    if (shape && shape.kind === oppositeKind) validIndices.push(index);
  });
  return {
    solver: 'figural-cube-net',
    validIndices,
    expectedName: SHAPE_NAME_ONE[oppositeKind],
  };
}

function solveTriangleCount(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure || figure.cells.length !== 1) return null;
  const segments = figure.cells[0].shapes.filter((s) => s.kind === 'segment');
  if (segments.length < 3) return null;
  const divisions = segments.length - 2;
  const expected = (divisions * (divisions + 1)) / 2;
  return {
    solver: 'figural-triangle-count',
    validIndices: numericValidIndices(question.options, new Fraction(expected, 1)),
    expectedFraction: new Fraction(expected, 1),
  };
}

function solveCubeCount(question: Question): SolverResult | null {
  const pairs = [...question.stem.matchAll(/(\d+)\s*×\s*(\d+)/g)];
  if (pairs.length === 0) return null;
  const expected = pairs.reduce((sum, m) => sum + Number(m[1]) * Number(m[2]), 0);
  return {
    solver: 'figural-cube-count',
    validIndices: numericValidIndices(question.options, new Fraction(expected, 1)),
    expectedFraction: new Fraction(expected, 1),
  };
}

function solveLever(question: Question): SolverResult | null {
  const stem = question.stem;
  let predicate: ((text: string) => boolean) | null = null;
  if (stem.includes('קרוב יותר לאיש הראשון')) {
    predicate = (t) => t.includes('האיש הראשון') && t.includes('קרוב');
  } else if (stem.includes('מרחק כפול')) {
    predicate = (t) => t.includes('הצד הרחוק');
  } else if (stem.includes('גלגלת אחת מקטינה')) {
    predicate = (t) => t.startsWith('אף אחת');
  }
  if (!predicate) return null;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    if (option.text && predicate?.(option.text)) validIndices.push(index);
  });
  return { solver: 'figural-lever', validIndices };
}

function solveRotationOddOne(question: Question): SolverResult | null {
  // The dot and the triangle mark sit opposite each other, so chirality is
  // in the triangle's orientation relative to the dot direction: rotations
  // keep (triangle rotation − dot angle) constant, a mirror flips it.
  const byRelation = new Map<number, number[]>();
  let ok = true;
  question.options.forEach((option, index) => {
    const cell = optCell(option);
    const dot = cell?.shapes.find((s) => s.kind === 'circle');
    const mark = cell?.shapes.find((s) => s.kind === 'triangle');
    if (!cell || !dot || !mark || dot.dx === undefined || dot.dy === undefined) {
      ok = false;
      return;
    }
    const dotAngle = (Math.atan2(dot.dy, dot.dx) * 180) / Math.PI;
    const relation = Math.round((((mark.rotation ?? 0) - dotAngle) % 360 + 360) % 360);
    byRelation.set(relation, [...(byRelation.get(relation) ?? []), index]);
  });
  if (!ok || byRelation.size !== 2) return null;
  const minorities = [...byRelation.values()].filter((idxs) => idxs.length === 1);
  if (minorities.length !== 1) return null;
  return { solver: 'figural-rotation-odd-one', validIndices: minorities[0] };
}

function solveMatrix2x2(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure || figure.cells.length !== 4) return null;
  const topLeft = singleShapeOf(figure.cells[0]);
  const topRight = singleShapeOf(figure.cells[1]);
  const bottomLeft = singleShapeOf(figure.cells[2]);
  if (!topLeft || !topRight || !bottomLeft) return null;
  // Rows keep the shape and change the fill; columns keep the fill and change the shape.
  const expectedKind = bottomLeft.kind;
  const expectedFill = topRight.fill;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const shape = singleShapeOf(optCell(option));
    if (shape && shape.kind === expectedKind && shape.fill === expectedFill) {
      validIndices.push(index);
    }
  });
  return { solver: 'figural-matrix-2x2', validIndices };
}

function solveInnerOuter(question: Question): SolverResult | null {
  const figure = question.figure;
  if (!figure || figure.cells.length !== 4) return null;
  const pairOf = (cell: FigureCell): { outer: Shape; inner: Shape } | null => {
    if (cell.shapes.length !== 2) return null;
    const sorted = [...cell.shapes].sort((a, b) => (b.scale ?? 0) - (a.scale ?? 0));
    return { outer: sorted[0], inner: sorted[1] };
  };
  const bottomLeft = pairOf(figure.cells[2]);
  if (!bottomLeft) return null;
  const expectedOuter = bottomLeft.inner.kind;
  const expectedInner = bottomLeft.outer.kind;
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const cell = optCell(option);
    const pair = cell ? pairOf(cell) : null;
    if (pair && pair.outer.kind === expectedOuter && pair.inner.kind === expectedInner) {
      validIndices.push(index);
    }
  });
  return { solver: 'figural-inner-outer', validIndices };
}

export function solveFigural(question: Question): SolverResult | null {
  const stem = question.stem;
  // §38: matrix families are detected structurally (grid + single
  // question cell + one shape per cell), never from stem wording —
  // stems no longer state the rule.
  const fig = question.figure;
  if (
    fig &&
    fig.cells.filter((c) => c.question).length === 1 &&
    fig.cells.every((c) => c.question || c.shapes.length === 1)
  ) {
    const distinctKinds = new Set(
      fig.cells.flatMap((c) => c.shapes.map((s) => s.kind)),
    ).size;
    if (fig.rows === 3 && fig.cols === 3 && distinctKinds >= 2) {
      return solveLatinMatrix(question);
    }
    if (fig.rows === 2 && fig.cols === 2) return solveMatrix2x2(question);
  }
  if (stem.includes('מופיעים שלושה צורות שונות')) return solveLatinMatrix(question);
  if (stem.includes('מהו המילוי שחסר')) return solveFillMatrix(question);
  if (stem.includes('כמה משולשים מופיעים')) return solveTriangleCount(question);
  if (stem.includes('מבנה קוביות')) return solveCubeCount(question);
  if (stem.includes('אינה מתאימה לשאר')) return solveOddShape(question);
  if (stem.includes('לשניים מימין לשמאל')) return solvePaperFold(question);
  if (stem.includes('רשת הקובייה')) return solveNetOpposite(question);
  if (stem.includes('אותה צורה מסובבת')) return solveRotationOddOne(question);
  if (stem.includes('הצורה גדלה בכל צעד')) return solveGrowing(question);
  if (stem.includes('מספר הצלעות גדל')) return solveDotSeries(question);
  if (stem.includes('סיבוב של רבע סיבוב') || stem.includes('שיקוף במראה אנכית')) {
    return solveRotationOrMirror(question);
  }
  if (stem.includes('הסתכלו על הסדרה') && stem.includes('סימן השאלה')) return solveShapeCycle(question);
  if (stem.includes('בכל שורה ובכל טור יש חוקיות')) return solveMatrix2x2(question);
  if (stem.includes('אנלוגיה הצורנית')) return solveInnerOuter(question);
  if (/כמה \S+ יש בציור/.test(stem)) return solveCounting(question);
  // Lever mechanics: three fixed physics scenarios, checked by rule keywords.
  if (
    stem.includes('קרוב יותר לאיש הראשון') ||
    stem.includes('מרחק כפול') ||
    stem.includes('גלגלת אחת')
  ) {
    return solveLever(question);
  }
  return null;
}

// ------------------------------------------------------------------- series

function primesUpTo(limit: number): number[] {
  const sieve = Array.from({ length: limit + 1 }, () => true);
  sieve[0] = false;
  sieve[1] = false;
  for (let i = 2; i * i <= limit; i += 1) {
    if (sieve[i]) for (let j = i * i; j <= limit; j += i) sieve[j] = false;
  }
  return sieve.flatMap((isPrime, i) => (isPrime ? [i] : []));
}

function lagrangeEval(points: { x: Fraction; y: Fraction }[], x: Fraction): Fraction {
  let result = new Fraction(0, 1);
  for (let i = 0; i < points.length; i += 1) {
    let term = points[i].y;
    for (let j = 0; j < points.length; j += 1) {
      if (i === j) continue;
      const numerator = x.sub(points[j].x);
      const denominator = points[i].x.sub(points[j].x);
      term = term.mul(numerator.div(denominator));
    }
    result = result.add(term);
  }
  return result;
}

export function solveSeries(question: Question): SolverResult | null {
  const displayPart = question.stem.split('?')[1] ?? question.stem;
  const tokens = displayPart.split(',').map((t) => t.trim()).filter(Boolean);
  const hideIndex = tokens.findIndex((t) => t.includes('□'));
  if (hideIndex < 0) return null;
  const known: { index: number; value: Fraction }[] = [];
  tokens.forEach((token, index) => {
    if (index === hideIndex) return;
    const value = Fraction.parse(token.replace(/[,]/g, ''));
    if (value) known.push({ index, value });
  });
  if (known.length < 2) return null;
  const byIndex = new Map(known.map((k) => [k.index, k.value]));
  const valueAt = (index: number) => byIndex.get(index);
  const candidates = new Map<string, { value: Fraction; priority: number }>();

  const addCandidate = (value: Fraction | null, priority: number) => {
    if (!value) return;
    const key = value.toString();
    const existing = candidates.get(key);
    if (!existing || priority < existing.priority) {
      candidates.set(key, { value, priority });
    }
  };

  // Consecutive known pairs (index i -> i+1) drive most rules.
  const stepPairs: { i: number; from: Fraction; to: Fraction }[] = [];
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    const from = valueAt(i);
    const to = valueAt(i + 1);
    if (from && to && i !== hideIndex && i + 1 !== hideIndex) stepPairs.push({ i, from, to });
  }

  // Constant difference.
  if (stepPairs.length > 0) {
    const diff = stepPairs[0].to.sub(stepPairs[0].from);
    if (stepPairs.every((p) => p.to.sub(p.from).equals(diff))) {
      const anchor = known[0];
      addCandidate(anchor.value.add(diff.mul(new Fraction(hideIndex - anchor.index, 1))), 1);
    }
  }
  // Constant ratio.
  if (stepPairs.length > 0 && !stepPairs[0].from.isZero()) {
    const ratio = stepPairs[0].to.div(stepPairs[0].from);
    if (
      stepPairs.every(
        (p) => !p.from.isZero() && p.to.div(p.from).equals(ratio),
      )
    ) {
      const anchor = known[0];
      let value = anchor.value;
      const steps = hideIndex - anchor.index;
      if (steps >= 0) {
        for (let s = 0; s < steps; s += 1) value = value.mul(ratio);
        addCandidate(value, 2);
      }
    }
  }
  // Affine recurrence a(n+1) = m*a(n) + c, fitted from two consecutive steps.
  if (stepPairs.length >= 2) {
    const [p, q] = stepPairs;
    const denom = q.from.sub(p.from);
    if (!denom.isZero()) {
      const m = q.to.sub(p.to).div(denom);
      const c = p.to.sub(m.mul(p.from));
      if (stepPairs.every((s) => s.to.equals(m.mul(s.from).add(c)))) {
        // Predict by walking from the nearest known index.
        let start = known[0];
        for (const k of known) if (Math.abs(k.index - hideIndex) < Math.abs(start.index - hideIndex)) start = k;
        let value = start.value;
        if (hideIndex > start.index) {
          for (let i = start.index; i < hideIndex; i += 1) value = m.mul(value).add(c);
        } else if (hideIndex < start.index) {
          for (let i = start.index; i > hideIndex; i -= 1) value = value.sub(c).div(m);
        }
        addCandidate(value, 3);
      }
    }
  }
  // Fibonacci-style: each term is the sum of the previous two.
  {
    let ok = true;
    for (let i = 2; i < tokens.length; i += 1) {
      const a = valueAt(i - 2);
      const b = valueAt(i - 1);
      const c = valueAt(i);
      if (a && b && c && !c.equals(a.add(b))) ok = false;
    }
    if (ok && hideIndex >= 2) {
      const a = valueAt(hideIndex - 2);
      const b = valueAt(hideIndex - 1);
      if (a && b) addCandidate(a.add(b), 4);
    }
  }
  // Alternating differences (+u, −d, +u, −d, ...).
  {
    const byParity = new Map<number, Fraction>();
    let ok = stepPairs.length >= 2;
    for (const p of stepPairs) {
      const diff = p.to.sub(p.from);
      const parity = p.i % 2;
      const existing = byParity.get(parity);
      if (existing && !existing.equals(diff)) ok = false;
      byParity.set(parity, diff);
    }
    if (ok && byParity.size === 2) {
      const anchor = known[0];
      let value = anchor.value;
      let cursor = anchor.index;
      while (cursor < hideIndex) {
        const diff = byParity.get(cursor % 2);
        if (!diff) break;
        value = value.add(diff);
        cursor += 1;
      }
      if (cursor === hideIndex) addCandidate(value, 7);
    }
  }
  // Interleaved: even and odd positions each form an arithmetic progression.
  {
    const fits = (parity: number): Fraction | null => {
      const seq = known.filter((k) => k.index % 2 === parity);
      if (seq.length < 2) return null;
      // At least one subsequence needs three known terms to constrain the
      // interleaved pattern; otherwise any sequence "fits" trivially.
      const otherCount = known.filter((k) => k.index % 2 !== parity).length;
      if (seq.length < 3 && otherCount < 3) return null;
      const step = seq[1].value.sub(seq[0].value).div(new Fraction(seq[1].index - seq[0].index, 1));
      // All gaps between consecutive same-parity knowns must match the step per 2 indices.
      for (let i = 1; i < seq.length; i += 1) {
        const gap = seq[i].value.sub(seq[i - 1].value);
        const perGap = step.mul(new Fraction(seq[i].index - seq[i - 1].index, 1));
        if (!gap.equals(perGap)) return null;
      }
      const base = seq[0];
      return base.value.add(step.mul(new Fraction(hideIndex - base.index, 1)));
    };
    const own = fits(hideIndex % 2);
    const other = fits(1 - (hideIndex % 2));
    if (own && other) addCandidate(own, 8);
  }
  // Quadratic (constant second difference) through the first three knowns.
  if (known.length >= 3) {
    const points = known.slice(0, 3).map((k) => ({ x: new Fraction(k.index, 1), y: k.value }));
    const predicted = lagrangeEval(points, new Fraction(hideIndex, 1));
    const fitsAll = known.every((k) =>
      lagrangeEval(points, new Fraction(k.index, 1)).equals(k.value),
    );
    if (fitsAll) addCandidate(predicted, 9);
  }
  // Consecutive primes.
  {
    const primes = primesUpTo(500);
    const primeSet = new Set(primes);
    if (known.every((k) => primeSet.has(k.value.toNumber()))) {
      const firstIdx = primes.indexOf(known[0].value.toNumber());
      const isConsecutive = known.every(
        (k) => primes[firstIdx + (k.index - known[0].index)] === k.value.toNumber(),
      );
      if (isConsecutive) {
        const expected = primes[firstIdx + (hideIndex - known[0].index)];
        if (expected !== undefined) addCandidate(new Fraction(expected, 1), 5);
      }
    }
  }
  // Squares of consecutive integers plus a constant offset.
  {
    outer: for (let base = 1; base <= 40; base += 1) {
      const offset = known[0].value.sub(new Fraction((base + known[0].index) ** 2, 1));
      const fitsAll = known.every((k) =>
        k.value.equals(new Fraction((base + k.index) ** 2, 1).add(offset)),
      );
      if (fitsAll) {
        addCandidate(new Fraction((base + hideIndex) ** 2, 1).add(offset), 6);
        break outer;
      }
    }
  }

  if (candidates.size === 0) return null;
  // Rule precedence (Occam): keep only the predictions of the simplest
  // rule family that fits every known term, so a quadratic through a
  // Fibonacci sequence cannot manufacture a false second answer.
  const minPriority = Math.min(...[...candidates.values()].map((c) => c.priority));
  const accepted = [...candidates.values()]
    .filter((c) => c.priority === minPriority)
    .map((c) => c.value);
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const value = parseOptionFraction(option.text);
    if (value && accepted.some((c) => c.approxEquals(value))) {
      validIndices.push(index);
    }
  });
  return { solver: 'series-rules', validIndices };
}

// --------------------------------------------------------------- arithmetic

function expressionFromStem(stem: string): string | null {
  const markers = ['כמה זה', 'מהי התוצאה של', 'מה התוצאה של'];
  for (const marker of markers) {
    const at = stem.indexOf(marker);
    if (at >= 0) {
      return stem.slice(at + marker.length).replace(/\?$/, '').trim();
    }
  }
  return null;
}

const DIGIT_SYMBOLS = ['□', '△', '○', '◇', '☆', 'A', 'B', 'C', 'D', 'X', 'Y', 'Z'];

function substituteSymbols(expr: string, assignment: Map<string, number>): string {
  let out = '';
  for (const ch of expr) {
    const value = assignment.get(ch);
    out += value === undefined ? ch : `(${value})`;
  }
  return out;
}

/**
 * Digit-system solver (§25.2): collects ALL equations in the stem and
 * solves them together over the digit domain 0–9 (no leading zero for a
 * stated two-digit number; all-different digits when the stem says so).
 * A single equation in two unknowns correctly reports underspecified.
 */
export function solveDigitSystem(question: Question): SolverResult | null {
  const stem = question.stem;
  if (!stem.includes('=')) return null;

  interface Equation {
    lhs: string;
    rhs: Fraction;
  }
  const equations: Equation[] = [];
  const unknowns: string[] = [];
  const noteUnknown = (sym: string) => {
    if (!unknowns.includes(sym)) unknowns.push(sym);
  };

  for (const rawSegment of stem.split(/[,;.!?\n]/)) {
    const segment = rawSegment.replace(/[×]/g, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-');
    const eqAt = segment.indexOf('=');
    if (eqAt < 0) continue;
    let lhs = segment.slice(0, eqAt);
    const rhsText = segment.slice(eqAt + 1).trim();
    const rhs = Fraction.parse(rhsText);
    if (!rhs) continue;
    // Strip leading prose ("נתון:", "וגם", "and", ...) up to the first
    // digit, symbol or parenthesis of the expression.
    let start = 0;
    while (start < lhs.length && !/[\d□△○◇☆A-DX-Z(]/.test(lhs[start])) start += 1;
    lhs = lhs.slice(start).trim();
    if (!lhs || !DIGIT_SYMBOLS.some((s) => lhs.includes(s))) continue;
    if (!/^[\d\s+\-*/()A-DX-Z□△○◇☆]+$/.test(lhs)) continue;
    for (const sym of DIGIT_SYMBOLS) if (lhs.includes(sym)) noteUnknown(sym);
    equations.push({ lhs, rhs });
  }
  if (equations.length === 0 || unknowns.length === 0 || unknowns.length > 5) return null;

  // Asked quantity: a single unknown or an expression over the unknowns.
  let askedExpr: string | null = null;
  const valueOf =
    stem.match(/value of\s*([A-Z□△○◇☆][A-Z□△○◇☆\s+\-*/×÷−–0-9()]*)/i) ??
    stem.match(/הערך של\s*([□△○◇☆][□△○◇☆\s+\-*/×÷−–0-9()]*)/) ??
    stem.match(/what is\s+(?:the value of\s+)?([A-Z□△○◇☆])\b/i);
  if (valueOf) {
    askedExpr = valueOf[1].trim().replace(/[×]/g, '*').replace(/[÷]/g, '/').replace(/[−–]/g, '-');
  } else if (unknowns.length === 1) {
    askedExpr = unknowns[0];
  }
  if (!askedExpr) return null;
  for (const sym of DIGIT_SYMBOLS) if (askedExpr.includes(sym)) noteUnknown(sym);
  if (unknowns.length > 5) return null;

  // The digit domain applies only where the stem says the unknowns are
  // digits: Latin-letter unknowns, adjacent symbols forming a number,
  // or explicit digit wording. General missing-number and two-unknown
  // system stems keep their existing solvers below.
  const hasDigitIndicator =
    /ספרה|digit|דו־ספרתי/i.test(stem) ||
    /[□△○◇☆]{2,}/.test(stem) ||
    unknowns.some((sym) => /[A-DX-Z]/.test(sym));
  const askedIsSingleSymbol = DIGIT_SYMBOLS.includes(askedExpr.trim());
  if (unknowns.length === 1 && !hasDigitIndicator) return null;
  if (!hasDigitIndicator && !askedIsSingleSymbol) return null;
  if (!hasDigitIndicator && /[*+\-/]/.test(askedExpr)) return null;

  const distinctDigits =
    stem.includes('כל סימן מייצג ספרה אחרת') || /different digit/i.test(stem);
  const noLeadingZero =
    stem.includes('דו־ספרתי') ||
    /two-digit/i.test(stem) ||
    /[□△○◇☆]{2,}/.test(stem) ||
    /\b[A-DX-Z]{2}\b/.test(stem);
  const leadingSymbol = noLeadingZero ? unknowns[0] : null;

  const askedValues = new Map<string, Fraction>();
  const assignment = new Map<string, number>();

  const enumerate = (position: number): void => {
    if (position === unknowns.length) {
      for (const eq of equations) {
        const substituted = substituteSymbols(eq.lhs, assignment);
        const value = evalExpression(substituted);
        if (!value || !value.equals(eq.rhs)) return;
      }
      const asked = evalExpression(substituteSymbols(askedExpr as string, assignment));
      if (asked) askedValues.set(asked.toString(), asked);
      return;
    }
    const sym = unknowns[position];
    for (let digit = 0; digit <= 9; digit += 1) {
      if (sym === leadingSymbol && digit === 0) continue;
      if (distinctDigits && [...assignment.values()].includes(digit)) continue;
      assignment.set(sym, digit);
      enumerate(position + 1);
      assignment.delete(sym);
    }
  };
  enumerate(0);

  if (askedValues.size === 0) {
    return {
      solver: 'digit-system',
      validIndices: [],
      underspecified: false,
      possibleValues: [],
    };
  }
  const values = [...askedValues.values()];
  const possibleValues = values.map((v) => v.toString());
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const value = parseOptionFraction(option.text);
    if (value && values.some((v) => v.approxEquals(value))) validIndices.push(index);
  });
  return {
    solver: 'digit-system',
    validIndices,
    expectedFraction: values.length === 1 ? values[0] : undefined,
    underspecified: values.length > 1,
    possibleValues,
  };
}

export function solveArithmetic(question: Question): SolverResult | null {
  const digitSystem = solveDigitSystem(question);
  if (digitSystem) return digitSystem;
  const stem = question.stem;
  const opts = question.options;

  const numeric = (expected: Fraction, solver: string): SolverResult => ({
    solver,
    validIndices: numericValidIndices(opts, expected),
    expectedFraction: expected,
  });

  // Divisibility.
  if (stem.includes('מתחלק ב־')) {
    const d = intsIn(stem)[0];
    if (d === undefined) return null;
    const validIndices: number[] = [];
    opts.forEach((option, index) => {
      const value = parseOptionFraction(option.text);
      if (value && value.den === 1 && ((value.num % d) + d) % d === 0) validIndices.push(index);
    });
    return { solver: 'arithmetic-divisibility', validIndices };
  }
  // Percent comparison.
  if (stem.includes('גדולה יותר מ־') || stem.includes('גדול יותר מ־')) {
    const threshold = intsIn(stem)[0];
    if (threshold === undefined) return null;
    const validIndices: number[] = [];
    opts.forEach((option, index) => {
      const value = parseOptionFraction(option.text);
      if (value && value.toNumber() > threshold) validIndices.push(index);
    });
    return { solver: 'arithmetic-percent-compare', validIndices };
  }
  // Probability.
  if (stem.includes('הסתברות')) {
    if (stem.includes('קובייה')) {
      let favorable: number | null = null;
      const greater = stem.match(/גדול מ־(\d+)/);
      const smaller = stem.match(/קטן מ־(\d+)/);
      const face = stem.match(/המספר (\d+)/);
      if (stem.includes('זוגי')) favorable = 3;
      else if (greater) favorable = [1, 2, 3, 4, 5, 6].filter((f) => f > Number(greater[1])).length;
      else if (smaller) favorable = [1, 2, 3, 4, 5, 6].filter((f) => f < Number(smaller[1])).length;
      else if (face) favorable = [1, 2, 3, 4, 5, 6].filter((f) => f === Number(face[1])).length;
      if (favorable === null) return null;
      return numeric(new Fraction(favorable, 6), 'arithmetic-probability-dice');
    }
    const balls = stem.match(/בכד (\d+) כדורים אדומים, (\d+) כחולים ו־(\d+) ירוקים/);
    if (balls) {
      const red = Number(balls[1]);
      const total = Number(balls[1]) + Number(balls[2]) + Number(balls[3]);
      return numeric(new Fraction(red, total), 'arithmetic-probability-balls');
    }
    return null;
  }
  // Circle inscribed in a square, answer kept in terms of פאי.
  if (stem.includes('שטח העיגול החסום')) {
    const area = intsIn(stem)[0];
    if (area === undefined) return null;
    const coeff = new Fraction(area, 4);
    const validIndices: number[] = [];
    opts.forEach((option, index) => {
      const match = option.text?.match(/(\d+(?:\.\d+)?)/);
      const value = match ? Fraction.parse(match[1]) : null;
      if (value && value.equals(coeff)) validIndices.push(index);
    });
    return {
      solver: 'arithmetic-circle-area',
      validIndices,
      expectedFraction: coeff,
      expectedName: `${coeff.toString()} פאי`,
    };
  }
  // Defined operation □⊕△.
  if (stem.includes('⊕')) {
    const defMatch = stem.match(/= ([^.]+)\. מהו הערך של (\d+)⊕(\d+)/);
    const askMatch = stem.match(/(\d+)⊕(\d+)/g);
    if (!defMatch && !askMatch) return null;
    const formula = defMatch?.[1];
    const pair = (defMatch ? [defMatch[2], defMatch[3]] : askMatch?.[0].split('⊕')) ?? [];
    if (!formula || pair.length !== 2) return null;
    const substituted = formula.replace(/□/g, `(${pair[0]})`).replace(/△/g, `(${pair[1]})`);
    const value = evalExpression(substituted);
    if (!value) return null;
    return numeric(value, 'arithmetic-defined-operation');
  }
  // Consecutive numbers from their sum.
  if (stem.includes('מספרים עוקבים')) {
    const match = stem.match(/סכום (\d+) מספרים עוקבים הוא (\d+)/);
    if (!match) return null;
    const count = Number(match[1]);
    const sum = Number(match[2]);
    const first = (sum - (count * (count - 1)) / 2) / count;
    if (!Number.isInteger(first)) return null;
    const largest = stem.includes('הגדול');
    return numeric(new Fraction(largest ? first + count - 1 : first, 1), 'arithmetic-consecutive');
  }
  // □ + △ and □ − △ system, asked product.
  if (stem.includes('□ + △') && stem.includes('□ − △')) {
    const nums = intsIn(stem);
    if (nums.length < 2) return null;
    const [sum, diff] = nums;
    const first = new Fraction(sum + diff, 2);
    const second = new Fraction(sum - diff, 2);
    return numeric(first.mul(second), 'arithmetic-system-pair');
  }
  // Two-digit number doubled.
  if (stem.includes('המספר הדו־ספרתי')) {
    const doubledText = stem.match(/שווה (\d+)/)?.[1];
    const doubled = doubledText === undefined ? undefined : Number(doubledText);
    if (doubled === undefined || doubled % 2 !== 0) return null;
    const num = doubled / 2;
    const digit = stem.includes('ספרת העשרות') ? Math.floor(num / 10) : num % 10;
    return numeric(new Fraction(digit, 1), 'arithmetic-two-digit');
  }
  // Sequential percent changes.
  if (stem.includes('לאחר מכן') && stem.includes('ביחס למחיר')) {
    const changes = [...stem.matchAll(/(עלה|ירד) ב־(\d+)%/g)];
    if (changes.length !== 2) return null;
    let factor = new Fraction(1, 1);
    for (const change of changes) {
      const p = Number(change[2]);
      const delta = new Fraction(p, 100);
      factor = factor.mul(change[1] === 'עלה' ? new Fraction(1, 1).add(delta) : new Fraction(1, 1).sub(delta));
    }
    const net = factor.sub(new Fraction(1, 1)).mul(new Fraction(100, 1));
    const pct = net.toNumber();
    const expectedText =
      Math.abs(pct) < 0.001
        ? 'נשאר זהה למקורי'
        : pct < 0
          ? `ירד ב־${Math.round(-pct)}%`
          : `עלה ב־${Math.round(pct)}%`;
    const validIndices: number[] = [];
    opts.forEach((option, index) => {
      if (option.text && normalizeText(option.text) === normalizeText(expectedText)) {
        validIndices.push(index);
      }
    });
    return { solver: 'arithmetic-percent-change', validIndices, expectedName: expectedText };
  }
  // Reverse percent (find the original price).
  if (stem.includes('המחיר המקורי')) {
    const p = stem.match(/ב־(\d+)%/)?.[1];
    const changed = stem.match(/הוא (\d+) שקלים/)?.[1];
    if (!p || !changed) return null;
    const factor = stem.includes('עלה ב־')
      ? new Fraction(100 + Number(p), 100)
      : new Fraction(100 - Number(p), 100);
    return numeric(new Fraction(Number(changed), 1).div(factor), 'arithmetic-percent-reverse');
  }
  // Average of a listed set.
  if (stem.includes('הממוצע של המספרים')) {
    const listPart = stem.split('?')[1] ?? '';
    const nums = intsIn(listPart);
    if (nums.length === 0) return null;
    const sum = nums.reduce((s, n) => s + n, 0);
    return numeric(new Fraction(sum, nums.length), 'arithmetic-average');
  }
  // Half / quarter of a number.
  const halfMatch = stem.match(/כמה זה (חצי|רבע) מ־(\d+)/);
  if (halfMatch) {
    const divisor = halfMatch[1] === 'חצי' ? 2 : 4;
    return numeric(new Fraction(Number(halfMatch[2]), divisor), 'arithmetic-fraction-of-word');
  }
  // Fraction of a total.
  const fractionOfMatch = stem.match(/כמה הם (\d+)\/(\d+) מ־(\d+)/);
  if (fractionOfMatch) {
    const value = new Fraction(Number(fractionOfMatch[3]) * Number(fractionOfMatch[1]), Number(fractionOfMatch[2]));
    return numeric(value, 'arithmetic-fraction-of');
  }
  // Percent of a total.
  const percentMatch = stem.match(/כמה הם (\d+)% מ־(\d+)/);
  if (percentMatch) {
    const value = new Fraction(Number(percentMatch[2]) * Number(percentMatch[1]), 100);
    return numeric(value, 'arithmetic-percent-of');
  }
  // Powers.
  const powerMatch = stem.match(/כמה זה (\d+)(²|³)/);
  if (powerMatch) {
    const base = Number(powerMatch[1]);
    const exp = powerMatch[2] === '²' ? 2 : 3;
    return numeric(new Fraction(base ** exp, 1), 'arithmetic-power');
  }
  // Geometry basics.
  if (stem.includes('מה היקף המלבן')) {
    const [l, w] = intsIn(stem);
    if (l === undefined || w === undefined) return null;
    return numeric(new Fraction(2 * (l + w), 1), 'arithmetic-geometry');
  }
  if (stem.includes('מה שטח המגרש')) {
    const [l, w] = intsIn(stem);
    if (l === undefined || w === undefined) return null;
    return numeric(new Fraction(l * w, 1), 'arithmetic-geometry');
  }
  if (stem.includes('מה שטח הריבוע')) {
    const [s] = intsIn(stem);
    if (s === undefined) return null;
    return numeric(new Fraction(s * s, 1), 'arithmetic-geometry');
  }
  if (stem.includes('מה שטח המשולש')) {
    const [base, height] = intsIn(stem);
    if (base === undefined || height === undefined) return null;
    return numeric(new Fraction(base * height, 2), 'arithmetic-geometry');
  }
  // Missing-number equations.
  if (stem.includes('המספר החסר')) {
    let match = stem.match(/(\d+) × □ \+ (\d+) = (\d+)/);
    if (match) {
      const value = new Fraction(Number(match[3]) - Number(match[2]), Number(match[1]));
      return numeric(value, 'arithmetic-missing-number');
    }
    match = stem.match(/\(□ \+ (\d+)\) × (\d+) = (\d+)/);
    if (match) {
      const value = new Fraction(Number(match[3]), Number(match[2])).sub(new Fraction(Number(match[1]), 1));
      return numeric(value, 'arithmetic-missing-number');
    }
    match = stem.match(/(\d+) × □ = (\d+)/);
    if (match) {
      return numeric(new Fraction(Number(match[2]), Number(match[1])), 'arithmetic-missing-number');
    }
    match = stem.match(/(?:□ \+ (\d+)|(\d+) \+ □) = (\d+)/);
    if (match) {
      const known = Number(match[1] ?? match[2]);
      return numeric(new Fraction(Number(match[3]) - known, 1), 'arithmetic-missing-number');
    }
    return null;
  }
  // Plain expressions: כמה זה …? / מהי התוצאה של …?
  const expr = expressionFromStem(stem);
  if (expr) {
    const value = evalExpression(expr);
    if (value) return numeric(value, 'arithmetic-expression');
  }
  return null;
}

// ------------------------------------------------------------- word problems

function wordNumeric(
  question: Question,
  expected: Fraction,
  solver: string,
): SolverResult {
  return {
    solver,
    validIndices: numericValidIndices(question.options, expected),
    expectedFraction: expected,
  };
}

export function solveWordProblem(question: Question): SolverResult | null {
  const stem = question.stem;
  let m: RegExpMatchArray | null;

  // Discount on a shirt, then buy q shirts.
  if ((m = stem.match(/מחירה של חולצה (\d+(?:\.\d+)?) שקלים\. בחנות יש מבצע של (\d+)% הנחה.*כמה עולות (\d+) חולצות/))) {
    const original = Fraction.parse(m[1]) ?? new Fraction(0, 1);
    const discount = Number(m[2]);
    const q = Number(m[3]);
    const sale = original.mul(new Fraction(100 - discount, 100));
    return wordNumeric(question, sale.mul(new Fraction(q, 1)), 'word-discount-quantity');
  }
  // Car: remaining distance after h hours.
  if ((m = stem.match(/במהירות של (\d+) קילומטרים בשעה\. המרחק הכולל ליעד הוא (\d+).*אחרי (\d+) שעות/))) {
    const expected = Number(m[2]) - Number(m[1]) * Number(m[3]);
    return wordNumeric(question, new Fraction(expected, 1), 'word-remaining-distance');
  }
  // Sharing in a ratio: the larger share.
  if ((m = stem.match(/מחלקים (\d+) שקלים בין שני אחים ביחס של (\d+) ל־(\d+)/))) {
    const total = Number(m[1]);
    const a = Number(m[2]);
    const b = Number(m[3]);
    const expected = new Fraction(total * Math.max(a, b), a + b);
    return wordNumeric(question, expected, 'word-ratio-share');
  }
  // Needed fifth score for a target average.
  if ((m = stem.match(/בארבעה מבחנים הם ([\d, ]+)\. מה הציון הדרוש.*יהיה (\d+) בדיוק/))) {
    const scores = intsIn(m[1]);
    const target = Number(m[2]);
    const expected = 5 * target - scores.reduce((s, n) => s + n, 0);
    return wordNumeric(question, new Fraction(expected, 1), 'word-needed-average');
  }
  // Fraction of warehouse balls used, find remainder.
  if ((m = stem.match(/במחסן היו (\d+) כדורים\. בשיעור הספורט השתמשו ב־(\d+)\/(\d+)/))) {
    const total = Number(m[1]);
    const used = new Fraction(total * Number(m[2]), Number(m[3]));
    return wordNumeric(
      question,
      new Fraction(total, 1).sub(used),
      'word-fraction-remainder',
    );
  }
  // Package savings.
  if ((m = stem.match(/חבילה של (\d+) עטיפות מחברות עולה (\d+) שקלים, ומחברת אחת בודדת עולה (\d+) שקלים\. כמה חוסך מי שקונה (\d+) חבילות/))) {
    const packSize = Number(m[1]);
    const packPrice = Number(m[2]);
    const single = Number(m[3]);
    const packs = Number(m[4]);
    const expected = packs * (packSize * single - packPrice);
    return wordNumeric(question, new Fraction(expected, 1), 'word-pack-savings');
  }
  // Age: in y years the father will be m times the son; father is f today.
  if ((m = stem.match(/בעוד (\d+) שנים יהיה גיל האב פי (\d+) מגיל הבן\. גיל האב היום הוא (\d+)/))) {
    const years = Number(m[1]);
    const multiple = Number(m[2]);
    const fatherNow = Number(m[3]);
    const son = new Fraction(fatherNow + years, multiple).sub(new Fraction(years, 1));
    return wordNumeric(question, son, 'word-age-multiple');
  }
  // Inverse proportion: workers and days.
  if ((m = stem.match(/(\d+) פועלים בונים קיר ב־(\d+) ימים\. תוך כמה ימים יבנו (\d+) פועלים/))) {
    const expected = new Fraction(Number(m[1]) * Number(m[2]), Number(m[3]));
    return wordNumeric(question, expected, 'word-inverse-work');
  }
  // Two taps filling a pool together.
  if ((m = stem.match(/ברז א׳ ממלא בריכה ב־(\d+) שעות, וברז ב׳ ממלא אותה ב־(\d+) שעות/))) {
    const t1 = Number(m[1]);
    const t2 = Number(m[2]);
    const expected = new Fraction(t1 * t2, t1 + t2);
    return wordNumeric(question, expected, 'word-combined-work');
  }
  // Train distance in minutes.
  if ((m = stem.match(/רכבת נוסעת במהירות קבועה של (\d+) קמ״ש\. כמה מרחק תעבור הרכבת ב־(\d+) דקות/))) {
    const expected = new Fraction(Number(m[1]) * Number(m[2]), 60);
    return wordNumeric(question, expected, 'word-speed-minutes');
  }
  // Average speed over two legs.
  if ((m = stem.match(/רכב נסע במהירות (\d+(?:\.\d+)?) קמ״ש במשך (\d+(?:\.\d+)?) שעות, ולאחר מכן במהירות (\d+(?:\.\d+)?) קמ״ש במשך (\d+(?:\.\d+)?) שעות/))) {
    const v1 = Fraction.parse(m[1]) as Fraction;
    const t1 = Fraction.parse(m[2]) as Fraction;
    const v2 = Fraction.parse(m[3]) as Fraction;
    const t2 = Fraction.parse(m[4]) as Fraction;
    const expected = v1.mul(t1).add(v2.mul(t2)).div(t1.add(t2));
    return wordNumeric(question, expected, 'word-average-speed');
  }
  // Age difference and sum.
  if ((m = stem.match(/הפרש הגילאים בין אב לבנו הוא (\d+) שנים, וסכום גיליהם (\d+)\. בן כמה (הבן|האב)/))) {
    const diff = Number(m[1]);
    const sum = Number(m[2]);
    const son = new Fraction(sum - diff, 2);
    const father = new Fraction(sum + diff, 2);
    return wordNumeric(question, m[3] === 'הבן' ? son : father, 'word-age-sum-diff');
  }
  // Notebook/pen two-equation system.
  if ((m = stem.match(/מחיר של (\d+) מחברות ו־(\d+) עטים הוא (\d+) שקלים\. מחיר של (\d+) מחברות ו־(\d+) עטים הוא (\d+) שקלים\. מה מחיר (מחברת אחת|עט אחד)/))) {
    const a1 = Number(m[1]);
    const b1 = Number(m[2]);
    const totalA = Number(m[3]);
    const a2 = Number(m[4]);
    const b2 = Number(m[5]);
    const totalB = Number(m[6]);
    const det = a1 * b2 - a2 * b1;
    if (det === 0) return null;
    const notebook = new Fraction(totalA * b2 - totalB * b1, det);
    const pen = new Fraction(a1 * totalB - a2 * totalA, det);
    return wordNumeric(
      question,
      m[7] === 'מחברת אחת' ? notebook : pen,
      'word-two-item-system',
    );
  }
  // One-step stories: two numbers, operation from the wording.
  const twoNums = intsIn(stem);
  if (twoNums.length >= 2) {
    const [a, b] = twoNums;
    if (/בסך הכול|עכשיו/.test(stem) && (stem.includes('הוסיפו') || stem.includes('בכד יש'))) {
      return wordNumeric(question, new Fraction(a + b, 1), 'word-one-step');
    }
    if (stem.includes('נמכרו') || stem.includes('יצאו לטיול') || stem.includes('אכלו')) {
      return wordNumeric(question, new Fraction(a - b, 1), 'word-one-step');
    }
    if (/כמה עולים|כמה עולות|כמה בלונים|כמה כיסאות/.test(stem)) {
      return wordNumeric(question, new Fraction(a * b, 1), 'word-one-step');
    }
    if (stem.includes('שווה בשווה') && stem.includes('כל ילד')) {
      return wordNumeric(question, new Fraction(a, b), 'word-one-step');
    }
    if (stem.includes('בכל קופסה') || stem.includes('בכל שורה')) {
      return wordNumeric(question, new Fraction(a * b, 1), 'word-one-step');
    }
  }
  return null;
}

// ---------------------------------------------------------------------- logic

function solveHeightOrdering(question: Question): SolverResult | null {
  const tallest = question.stem.includes('הגבוה מכולם');
  const shortest = question.stem.includes('הנמוך מכולם');
  if (!tallest && !shortest) return null;
  const names = question.options.map((o) => o.text ?? '');
  if (names.some((n) => !n)) return null;
  const tallerThan: [string, string][] = []; // [taller, shorter]
  const relationRe = /([א-ת]{2,})\s+(גבוהה|גבוה|נמוכה|נמוך)\s+מ־([א-ת]{2,})/g;
  let match: RegExpMatchArray | null;
  while ((match = relationRe.exec(question.stem)) !== null) {
    const [, first, word, second] = match;
    if (word.startsWith('גבוה')) tallerThan.push([first, second]);
    else tallerThan.push([second, first]);
  }
  if (tallerThan.length === 0) return null;
  // Brute-force all orderings (names are few) and keep consistent ones.
  const permutations: string[][] = [];
  const permute = (items: string[], prefix: string[] = []) => {
    if (items.length === 0) {
      permutations.push(prefix);
      return;
    }
    items.forEach((item, i) => {
      permute([...items.slice(0, i), ...items.slice(i + 1)], [...prefix, item]);
    });
  };
  permute(names);
  const consistent = permutations.filter((order) => {
    const position = new Map(order.map((name, i) => [name, i]));
    return tallerThan.every(
      ([taller, shorter]) =>
        (position.get(taller) ?? -1) > (position.get(shorter) ?? Infinity),
    );
  });
  if (consistent.length === 0) return null;
  const alwaysExtremal = names.filter((name) =>
    consistent.every((order) =>
      tallest ? order[order.length - 1] === name : order[0] === name,
    ),
  );
  const validIndices = alwaysExtremal
    .map((name) => names.indexOf(name))
    .filter((i) => i >= 0);
  return { solver: 'logic-height-ordering', validIndices };
}

function solveQuantifier(question: Question): SolverResult | null {
  const stem = question.stem;
  if (!stem.includes('איזו מסקנה נכונה בהכרח')) return null;

  type Pred = 'T' | 'S' | 'R' | 'B' | 'OnTable' | 'Red' | 'Sci' | 'Acc' | 'Learn' | 'Lib' | 'Reads' | 'M' | 'A' | 'C';
  interface Scenario {
    name: string;
    signature: string;
    preds: Pred[];
    hero: number;
    nonemptyOf: Pred[];
    premises: (has: (p: Pred, el: number) => boolean) => boolean;
    heroPremise?: (has: (p: Pred, el: number) => boolean) => boolean;
    conclude: (text: string, has: (p: Pred, el: number) => boolean) => boolean | 'unknown-marker' | null;
  }

  const every = (fn: (el: number) => boolean) => [0, 1, 2].every(fn);
  const some = (fn: (el: number) => boolean) => [0, 1, 2].some(fn);

  const scenarios: Scenario[] = [
    {
      name: 'logic-quantifier-shapes',
      signature: 'כל המשולשים הם צורות',
      preds: ['T', 'S', 'R'],
      hero: -1,
      nonemptyOf: ['T'],
      premises: (has) => every((el) => (!has('T', el) || has('S', el)) && (!has('R', el) || !has('T', el))),
      conclude: (text, has) => {
        if (text.includes('אינן ריבועים')) return some((el) => has('S', el) && !has('R', el));
        if (text.includes('כל הצורות הן משולשים')) return every((el) => !has('S', el) || has('T', el));
        if (text.includes('כל הריבועים הם צורות')) return every((el) => !has('R', el) || has('S', el));
        if (text.includes('חלק מהמשולשים הם ריבועים')) return some((el) => has('T', el) && has('R', el));
        return null;
      },
    },
    {
      name: 'logic-quantifier-books',
      signature: 'חלק מהספרים שעל השולחן',
      preds: ['B', 'OnTable', 'Red', 'Sci'],
      hero: -1,
      nonemptyOf: [],
      premises: (has) =>
        some((el) => has('B', el) && has('OnTable', el) && has('Red', el)) &&
        every((el) => !(has('B', el) && has('Red', el)) || has('Sci', el)),
      conclude: (text, has) => {
        if (text.includes('חלק מספרי המדע')) return some((el) => has('Sci', el) && has('OnTable', el));
        if (text.includes('כל ספרי המדע')) return every((el) => !has('Sci', el) || has('OnTable', el));
        if (text.includes('כל הספרים על השולחן')) return every((el) => !(has('B', el) && has('OnTable', el)) || has('Sci', el));
        if (text.includes('אין ספרי מדע על השולחן')) return !some((el) => has('Sci', el) && has('OnTable', el));
        return null;
      },
    },
    {
      name: 'logic-quantifier-only',
      signature: 'רק מי שלמד היטב',
      preds: ['Acc', 'Learn'],
      hero: 0,
      nonemptyOf: [],
      premises: (has) => every((el) => !has('Acc', el) || has('Learn', el)),
      heroPremise: (has) => has('Acc', 0),
      conclude: (text, has) => {
        if (text === 'דני למד היטב') return has('Learn', 0);
        if (text === 'דני לא למד היטב') return !has('Learn', 0);
        if (text.includes('כל מי שלמד היטב')) return every((el) => !has('Learn', el) || has('Acc', el));
        if (text.includes('אין לדעת')) return 'unknown-marker';
        return null;
      },
    },
    {
      name: 'logic-quantifier-librarian',
      signature: 'כל הספרנים קוראים ספרים',
      preds: ['Lib', 'Reads'],
      hero: 0,
      nonemptyOf: [],
      premises: (has) => every((el) => !has('Lib', el) || has('Reads', el)),
      heroPremise: (has) => has('Reads', 0),
      conclude: (text, has) => {
        if (text.includes('לא ניתן להסיק')) return 'unknown-marker';
        if (text === 'מרים היא ספרנית') return has('Lib', 0);
        if (text.includes('אינה ספרנית')) return !has('Lib', 0);
        if (text.includes('כל מי שקורא')) return every((el) => !has('Reads', el) || has('Lib', el));
        return null;
      },
    },
    {
      name: 'logic-quantifier-animals',
      signature: 'כל העכברים הם חיות',
      preds: ['M', 'A', 'C'],
      hero: -1,
      nonemptyOf: [],
      premises: (has) =>
        every((el) => !has('M', el) || has('A', el)) &&
        some((el) => has('A', el) && has('C', el)),
      conclude: (text, has) => {
        if (text.includes('לא ניתן להסיק')) return 'unknown-marker';
        if (text.includes('חלק מהעכברים')) return some((el) => has('M', el) && has('C', el));
        if (text.includes('כל החתולים')) return every((el) => !has('C', el) || has('M', el));
        if (text.includes('אין חתולים')) return !some((el) => has('A', el) && has('C', el));
        return null;
      },
    },
  ];

  const scenario = scenarios.find((s) => stem.includes(s.signature));
  if (!scenario) return null;

  const predCount = scenario.preds.length;
  const totalAssignments = 1 << (predCount * 3);
  const models: boolean[][][] = [];
  for (let mask = 0; mask < totalAssignments; mask += 1) {
    const assign: boolean[][] = scenario.preds.map((_, p) =>
      [0, 1, 2].map((el) => (mask & (1 << (p * 3 + el))) !== 0),
    );
    const has = (pred: Pred, el: number) => assign[scenario.preds.indexOf(pred)][el];
    if (!scenario.premises(has)) continue;
    if (scenario.heroPremise && !scenario.heroPremise(has)) continue;
    if (scenario.nonemptyOf.some((pred) => ![0, 1, 2].some((el) => has(pred, el)))) continue;
    models.push(assign);
  }
  if (models.length === 0) return null;

  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    const text = option.text ?? '';
    const hasFor = (assign: boolean[][]) => (pred: Pred, el: number) =>
      assign[scenario.preds.indexOf(pred)][el];
    const first = scenario.conclude(text, hasFor(models[0]));
    if (first === null) return;
    if (first === 'unknown-marker') {
      // "Cannot be concluded with certainty" is valid exactly when the
      // underlying positive claim is NOT entailed by the premises.
      const positiveByText: Record<string, string> = {
        'אין לדעת אם דני למד': 'דני למד היטב',
        'לא ניתן להסיק בוודאות שמרים ספרנית': 'מרים היא ספרנית',
        'לא ניתן להסיק בוודאות שעכבר כלשהו הוא חתול': 'חלק מהעכברים הם חתולים',
      };
      const positive = positiveByText[text];
      if (!positive) return;
      const positiveEntailed = models.every(
        (assign) => scenario.conclude(positive, hasFor(assign)) === true,
      );
      if (!positiveEntailed) validIndices.push(index);
      return;
    }
    const entailed = models.every((assign) => scenario.conclude(text, hasFor(assign)) === true);
    if (entailed) validIndices.push(index);
  });
  return { solver: scenario.name, validIndices };
}

export function solveLogic(question: Question): SolverResult | null {
  return solveQuantifier(question) ?? solveHeightOrdering(question);
}

// --------------------------------------------------------------------- verbal

function relationOfPair(a: string, b: string): string | null {
  for (const relation of RELATIONS) {
    if (relation.pairs.some(([x, y]) => x === a && y === b)) return relation.name;
  }
  return null;
}

export function solveVerbal(question: Question): SolverResult | null {
  const stem = question.stem;

  // Analogy missing word: a : b = c : ?
  const missingMatch = stem.match(/^(.+?) : (.+?) = (.+?) : \?$/);
  if (missingMatch) {
    const [, a, b, c] = missingMatch;
    const relation = relationOfPair(a.trim(), b.trim());
    if (!relation) return null;
    const validIndices: number[] = [];
    question.options.forEach((option, index) => {
      if (option.text && relationOfPair(c.trim(), option.text.trim()) === relation) {
        validIndices.push(index);
      }
    });
    return { solver: 'verbal-analogy-missing', validIndices, expectedName: relation };
  }
  // Analogy pair choice.
  const pairMatch = stem.match(/^אנלוגיה: (.+?) : (.+?) —/);
  if (pairMatch) {
    const relation = relationOfPair(pairMatch[1].trim(), pairMatch[2].trim());
    if (!relation) return null;
    const validIndices: number[] = [];
    question.options.forEach((option, index) => {
      const parts = (option.text ?? '').split(':').map((s) => s.trim());
      if (parts.length === 2 && relationOfPair(parts[0], parts[1]) === relation) {
        validIndices.push(index);
      }
    });
    return { solver: 'verbal-analogy-pair', validIndices, expectedName: relation };
  }
  // Odd word out.
  if (stem.includes('יוצאת דופן')) {
    const categoryOf = new Map<string, string>();
    for (const [category, words] of WORD_CATEGORIES) {
      for (const word of words) categoryOf.set(word, category);
    }
    const cats = question.options.map((o) => categoryOf.get(o.text ?? ''));
    if (cats.some((c) => c === undefined)) return null;
    const counts = new Map<string, number>();
    for (const cat of cats) counts.set(cat as string, (counts.get(cat as string) ?? 0) + 1);
    const validIndices: number[] = [];
    question.options.forEach((_option, index) => {
      const cat = cats[index] as string;
      const othersAllDifferent = cats.every((c, i) => i === index || c !== cat);
      if (counts.get(cat) === 1 && othersAllDifferent) validIndices.push(index);
    });
    return { solver: 'verbal-odd-word', validIndices };
  }
  // Synonym / antonym vocabulary.
  const vocabMatch = stem.match(/(?:הנרדפת|ההפוכה) ל־(.+?)\?/);
  if (vocabMatch) {
    const synonym = stem.includes('הנרדפת');
    const pairs = synonym
      ? [...SYNONYM_PAIRS, ...GIFTED_SYNONYM_PAIRS]
      : [...ANTONYM_PAIRS, ...GIFTED_ANTONYM_PAIRS];
    const word = vocabMatch[1].trim();
    const pair = pairs.find(([a, b]) => a === word || b === word);
    if (!pair) return null;
    const partner = pair[0] === word ? pair[1] : pair[0];
    const validIndices: number[] = [];
    question.options.forEach((option, index) => {
      if (option.text === partner) validIndices.push(index);
    });
    return {
      solver: synonym ? 'verbal-synonym' : 'verbal-antonym',
      validIndices,
      expectedName: partner,
    };
  }
  // Idiom meaning.
  if (stem.includes('משמעות הביטוי')) {
    const idiomMatch = stem.match(/"([^"]+)"/);
    if (!idiomMatch) return null;
    const entry = [...IDIOM_PAIRS, ...GIFTED_IDIOM_PAIRS].find(
      ([idiom]) => idiom === idiomMatch[1],
    );
    if (!entry) return null;
    const validIndices: number[] = [];
    question.options.forEach((option, index) => {
      if (option.text === entry[1]) validIndices.push(index);
    });
    return { solver: 'verbal-idiom', validIndices, expectedName: entry[1] };
  }
  return null;
}

/** §31 variable equations: one/two unknowns, sum/difference/product conditions. */
export function solveVariables(question: Question): SolverResult | null {
  const stem = question.stem;
  if (!/[A-Za-z]/.test(stem)) return null;
  const numericIndexOf = (value: number): number[] => {
    const out: number[] = [];
    question.options.forEach((option, index) => {
      if (option.text === undefined) return;
      const parsed = Number.parseFloat(option.text.trim());
      if (Number.isFinite(parsed) && parsed === value) out.push(index);
    });
    return out;
  };
  const resultFor = (value: number): SolverResult => ({
    solver: 'variables',
    validIndices: numericIndexOf(value),
    expectedFraction: new Fraction(value, 1),
  });

  const sumMatch =
    stem.match(/([A-Za-z])\s*\+\s*([A-Za-z])\s*=\s*(\d+)/) ??
    stem.match(/סכום ([A-Za-z]) ו[־-]([A-Za-z]) הוא (\d+)/);
  const askedMatch = stem.match(/מה הערך של ([A-Za-z])\?/);
  const diffMatch = stem.match(/([A-Za-z])\s*[−-]\s*([A-Za-z])\s*=\s*(-?\d+)/);
  const prodMatch = stem.match(/מכפלתם היא (\d+)/);

  if (sumMatch) {
    const [, v1, v2, sumRaw] = sumMatch;
    const sum = Number(sumRaw);
    // Stems with additional equations in other phrasings belong to the
    // general arithmetic solver family — don't claim them here.
    const equalsCount = (stem.match(/=/g) ?? []).length;
    if (equalsCount > 1 && !diffMatch && !prodMatch) return null;
    if (prodMatch) {
      const product = Number(prodMatch[1]);
      const disc = sum * sum - 4 * product;
      const root = Math.sqrt(disc);
      if (disc < 0 || !Number.isInteger(root) || (sum - root) % 2 !== 0) {
        return { solver: 'variables', validIndices: [] };
      }
      const smaller = (sum - root) / 2;
      const larger = (sum + root) / 2;
      if (/הקטן מביניהם/.test(stem)) return resultFor(smaller);
      if (smaller === larger) return resultFor(smaller);
      return {
        solver: 'variables',
        validIndices: [],
        underspecified: true,
        possibleValues: [`${v1}=${smaller}, ${v2}=${larger}`, `${v1}=${larger}, ${v2}=${smaller}`],
        suggestion: `שאלו על הערך הקטן מביניהם, או הוסיפו תנאי הקובע איזה מהמספרים הוא ${v1}.`,
      };
    }
    if (diffMatch) {
      const diff = Number(diffMatch[3]);
      const value = (sum + diff) / 2;
      if (!Number.isInteger(value)) return { solver: 'variables', validIndices: [] };
      return resultFor(value);
    }
    // One equation, two unknowns → UNDERSPECIFIED (§31.5). Never deleted.
    const samples = [1, 2, 3]
      .filter((k) => sum - k >= 1)
      .map((k) => `${v1}=${k}, ${v2}=${sum - k}`);
    return {
      solver: 'variables',
      validIndices: [],
      underspecified: true,
      possibleValues: samples.length > 0 ? samples : [`${v1}=1, ${v2}=${sum - 1}`],
      suggestion: `הוסיפו משוואה שנייה, למשל ${v1} − ${v2} = 2, כדי לקבוע את ${v1} באופן יחיד.`,
    };
  }

  const singleMatch = stem.match(/([A-Za-z])\s*\+\s*(\d+)\s*=\s*(\d+)/);
  if (singleMatch) {
    return resultFor(Number(singleMatch[3]) - Number(singleMatch[2]));
  }
  void askedMatch;
  return null;
}

/** §31 mechanics: lever torque comparison from the stem numbers. */
export function solveMechanics(question: Question): SolverResult | null {
  const match = question.stem.match(
    /משא של (\d+) ק״ג במרחק (\d+) מטר מהציר, ובצד ימין משא של (\d+) ק״ג במרחק (\d+) מטר/,
  );
  if (!match) return null;
  const left = Number(match[1]) * Number(match[2]);
  const right = Number(match[3]) * Number(match[4]);
  const expectedName =
    left > right ? 'צד שמאל ירד' : right > left ? 'צד ימין ירד' : 'שני הצדדים יישארו מאוזנים';
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    if (option.text === expectedName) validIndices.push(index);
  });
  return { solver: 'mechanics', validIndices, expectedName };
}

/** §31 English chapter: look the sentence up in the shared bank. */
export function solveEnglish(question: Question): SolverResult | null {
  const quoted = question.stem.match(/"([^"]+)"/);
  if (!quoted) return null;
  const expectedName = lookupEnglish(quoted[1]);
  if (!expectedName) return { solver: 'english', validIndices: [] };
  const validIndices: number[] = [];
  question.options.forEach((option, index) => {
    if (option.text === expectedName) validIndices.push(index);
  });
  return { solver: 'english', validIndices, expectedName };
}

export function solveQuestion(question: Question, passage?: Passage): SolverResult | null {
  void passage;
  switch (question.topicId) {
    case 'figures':
      return solveFigural(question);
    case 'series':
      return solveSeries(question);
    case 'arithmetic':
      return solveVariables(question) ?? solveArithmetic(question);
    case 'wordproblems':
      return solveWordProblem(question);
    case 'logic':
      return solveLogic(question);
    case 'verbal':
      return solveVerbal(question);
    case 'mechanics':
      return solveMechanics(question);
    case 'english':
      return solveEnglish(question);
    default:
      return null;
  }
}
