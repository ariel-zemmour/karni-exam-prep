import { Fraction, solveQuestion } from './solvers';
import type { SolverResult } from './solvers';
import type { Passage, Question } from '../types';

/**
 * Answer audit (§18.3 as amended by §25): runs the independent solvers
 * over the whole stem and compares with the marked key and explanation.
 *
 * Verdicts (§25.3) — a flagged question is NEVER deleted by the audit:
 *  - 'VALID'          conditions give exactly one answer, matching the key;
 *  - 'UNDERSPECIFIED' conditions give more than one answer (repair queue,
 *                     hidden from the children's library, kept in source);
 *  - 'CONTRADICTORY'  no solution, or the marked answer does not satisfy
 *                     the conditions (repair queue, high priority).
 *
 * status stays backward-compatible: 'pass'/'label-pass' ⇔ VALID,
 * 'fail' ⇔ not VALID.
 */

export type AuditStatus = 'pass' | 'label-pass' | 'fail';
/** §34 adds MALFORMED: no visible blank, or stem/options do not match the asked task. */
export type AuditVerdict = 'VALID' | 'UNDERSPECIFIED' | 'CONTRADICTORY' | 'MALFORMED';

export interface AuditOutcome {
  solver: string;
  status: AuditStatus;
  verdict: AuditVerdict;
  validIndices: number[];
  problems: string[];
  possibleAnswers?: string[];
}

const LETTERS = ['א', 'ב', 'ג', 'ד'];

const SENTENCE_LABELS = new Set([
  'השלמת משפט',
  'השלמת משפט (שני חסרים)',
  'כיסוי מתאים',
  'אמא וצעיר',
  'מקום ופעולה',
  'מקצוע וכלי',
  'מוצר וחומר',
  'חלק ושלם',
]);

function claimedLetters(explanation: string): string[] {
  const found: string[] = [];
  const re = /(?:התשובה הנכונה היא|הנכונה היא|התשובה היא)\s*([אבגדה])\b/g;
  let match: RegExpMatchArray | null;
  while ((match = re.exec(explanation)) !== null) found.push(match[1]);
  return found;
}

function explanationNumbers(explanation: string): Fraction[] {
  const tokens = explanation.match(/-?\d+\/\d+|-?\d+(?:\.\d+)?/g) ?? [];
  const values: Fraction[] = [];
  for (const token of tokens) {
    const value = Fraction.parse(token);
    if (value) values.push(value);
  }
  return values;
}

function checkExplanation(
  question: Question,
  result: SolverResult,
  problems: string[],
): void {
  const explanation = question.explanation;
  const correctLetter = LETTERS[question.correctIndex];
  for (const letter of claimedLetters(explanation)) {
    if (letter !== correctLetter) {
      problems.push(`explanation claims letter ${letter} but key is ${correctLetter}`);
    }
  }
  if (result.expectedFraction) {
    const numbers = explanationNumbers(explanation);
    const expected = result.expectedFraction as Fraction;
    // Explanations may round to one decimal (e.g. average speed 66.7).
    const mentionsValue = numbers.some(
      (n) => n.approxEquals(expected) || Math.abs(n.toNumber() - expected.toNumber()) <= 0.051,
    );
    const correctText = question.options[question.correctIndex]?.text;
    const mentionsCorrectText =
      correctText !== undefined && explanation.includes(correctText);
    if (!mentionsValue && !mentionsCorrectText) {
      problems.push(
        `explanation does not mention the computed answer ${result.expectedFraction.toString()}`,
      );
    }
  } else if (result.expectedName) {
    if (!explanation.includes(result.expectedName)) {
      // Analogy pair options like "a : b" are phrased in prose in the
      // explanation; accept both halves being mentioned.
      const parts = result.expectedName.split(':').map((s) => s.trim());
      const bothParts = parts.length === 2 && parts.every((p) => p && explanation.includes(p));
      if (!bothParts) {
        problems.push(`explanation does not name the computed answer (${result.expectedName})`);
      }
    }
  }
}

function stemToken(word: string): string {
  // Strip common Hebrew prefixes (definite article, conjunctions,
  // prepositions) so "הצמחים" and "צמחים" match, plus light suffixes.
  let token = word;
  const prefixes = ['ובה', 'וב', 'וה', 'ה', 'ו', 'ב', 'ל', 'מ', 'ש', 'כב', 'כ'];
  for (let round = 0; round < 3; round += 1) {
    const prefix = prefixes.find(
      (p) => token.startsWith(p) && token.length - p.length >= 3,
    );
    if (!prefix) break;
    token = token.slice(prefix.length);
  }
  if (token.length > 5 && (token.endsWith('ות') || token.endsWith('ים'))) {
    token = token.slice(0, -2);
  } else if (token.length > 4 && token.endsWith('ה')) {
    token = token.slice(0, -1);
  }
  return token;
}

function contentTokens(text: string): Set<string> {
  const stop = new Set(['של', 'את', 'הוא', 'היא', 'ומה', 'אשר', 'על', 'עם', 'מן', 'אל', 'בין', 'אחר', 'אחת', 'אחד']);
  return new Set(
    text
      .replace(/[^\u05D0-\u05EA0-9\s-]/g, ' ')
      .split(/\s+/)
      .map((w) => stemToken(w.trim()))
      .filter((w) => w.length >= 3 && !stop.has(w)),
  );
}

// ---- §52 malformed placeholder equations ---------------------------------
// A missing-number equation is MALFORMED when an operator leads the
// equation ("× 9 □ + 49 = 13") or a single-unknown item repeats the
// placeholder. Both common readings are solved exactly; the verdict is
// MALFORMED regardless, and the readings are recorded for the queue.
export interface PlaceholderReading {
  label: string;
  value: Fraction | null;
}

type LinForm = { a: Fraction; b: Fraction };

function linConst(v: Fraction): LinForm {
  return { a: new Fraction(0, 1), b: v };
}

function parseLinForm(tokens: string[]): LinForm | null {
  let pos = 0;
  const peek = (): string | undefined => tokens[pos];
  const isAddOp = (t: string | undefined): boolean => t === '+' || t === '−' || t === '-';
  const isMulOp = (t: string | undefined): boolean =>
    t === '×' || t === '÷' || t === '*' || t === '/';
  function parseFactor(): LinForm | null {
    const token = tokens[pos];
    if (token === undefined) return null;
    if (token === '+') {
      pos += 1;
      return parseFactor();
    }
    if (token === '−' || token === '-') {
      pos += 1;
      const inner = parseFactor();
      return inner ? { a: inner.a.neg(), b: inner.b.neg() } : null;
    }
    if (token === '(') {
      pos += 1;
      const inner = parseExpr();
      if (!inner || tokens[pos] !== ')') return null;
      pos += 1;
      return inner;
    }
    if (token === '□') {
      pos += 1;
      return { a: new Fraction(1, 1), b: new Fraction(0, 1) };
    }
    const value = Fraction.parse(token);
    if (!value) return null;
    pos += 1;
    return linConst(value);
  }
  function parseTerm(): LinForm | null {
    let left = parseFactor();
    if (!left) return null;
    while (isMulOp(peek())) {
      const op = tokens[pos];
      pos += 1;
      const right = parseFactor();
      if (!right) return null;
      if (op === '×' || op === '*') {
        if (left.a.equals(new Fraction(0, 1))) {
          left = { a: right.a.mul(left.b), b: right.b.mul(left.b) };
        } else if (right.a.equals(new Fraction(0, 1))) {
          left = { a: left.a.mul(right.b), b: left.b.mul(right.b) };
        } else {
          return null;
        }
      } else {
        if (!right.a.equals(new Fraction(0, 1)) || right.b.equals(new Fraction(0, 1))) {
          return null;
        }
        left = { a: left.a.div(right.b), b: left.b.div(right.b) };
      }
    }
    return left;
  }
  function parseExpr(): LinForm | null {
    let left = parseTerm();
    if (!left) return null;
    while (isAddOp(peek())) {
      const op = tokens[pos];
      pos += 1;
      const right = parseTerm();
      if (!right) return null;
      left =
        op === '+'
          ? { a: left.a.add(right.a), b: left.b.add(right.b) }
          : { a: left.a.sub(right.a), b: left.b.sub(right.b) };
    }
    return left;
  }
  const result = parseExpr();
  return result && pos === tokens.length ? result : null;
}

function solveLinEquation(lhs: string[], rhs: string[]): Fraction | null {
  const left = parseLinForm(lhs);
  const right = parseLinForm(rhs);
  if (!left || !right) return null;
  const coeff = left.a.sub(right.a);
  if (coeff.equals(new Fraction(0, 1))) return null;
  return right.b.sub(left.b).div(coeff);
}

function equationTokenize(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?|□|[+−\-×÷*/()]/g) ?? [];
}

function normalizeOps(text: string): string {
  return text.replace(/\*/g, '×').replace(/\//g, '÷').replace(/ - /g, ' − ');
}

function placeholderEquationSegment(stem: string): string | undefined {
  return stem
    .split('?')
    .map((s) => s.trim())
    .find((s) => s.includes('=') && s.includes('□'));
}

/** §52: operator-led equation, or repeated placeholder in a single-unknown item. */
export function isMalformedPlaceholderEquation(stem: string): boolean {
  if (!stem.includes('□') || !stem.includes('=')) return false;
  const segment = placeholderEquationSegment(stem);
  if (segment && /^[+−\-×÷*/]/.test(segment)) return true;
  if (stem.startsWith('מהו המספר החסר') && (stem.match(/□/g) ?? []).length > 1) {
    return true;
  }
  return false;
}

/** §52.1/§52.3: the two common readings of a malformed placeholder equation. */
export function placeholderEquationReadings(stem: string): PlaceholderReading[] {
  const segment = placeholderEquationSegment(stem);
  if (!segment) return [];
  const eq = segment.replace(/\.$/, '').trim();
  const eqIndex = eq.indexOf('=');
  const lhsRaw = eq.slice(0, eqIndex).trim();
  const rhsRaw = eq.slice(eqIndex + 1).trim();
  const lead = lhsRaw.match(
    /^([+−\-×÷*/])\s*(\d+(?:\.\d+)?)\s*□\s*([+−\-×÷*/])\s*(\d+(?:\.\d+)?)$/,
  );
  if (lead) {
    const [, op1, aNum, op2, bNum] = lead;
    const rhsTokens = equationTokenize(rhsRaw);
    const reading1 = solveLinEquation(['□', op1, aNum, op2, bNum], rhsTokens);
    const reading2 = solveLinEquation(['□', op1, aNum], [...rhsTokens, op2, bNum]);
    return [
      {
        label: normalizeOps(`□ ${op1} ${aNum} ${op2} ${bNum} = ${rhsRaw}`),
        value: reading1,
      },
      {
        label: normalizeOps(`□ ${op1} ${aNum} = ${rhsRaw} ${op2} ${bNum}`),
        value: reading2,
      },
    ];
  }
  // Repeated placeholder: read every □ as the same unknown.
  const repeated = solveLinEquation(equationTokenize(lhsRaw), equationTokenize(rhsRaw));
  return [{ label: normalizeOps(eq), value: repeated }];
}

/** §52.3: does any reading's solution appear among the options? */
export function placeholderReadingMatchesOption(question: Question): boolean {
  const readings = placeholderEquationReadings(question.stem);
  if (readings.length === 0) return false;
  const optionValues = question.options
    .map((o) => Fraction.parse((o.text ?? '').replace('−', '-').trim().replace(/,/g, '')))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));
  return readings.some(
    (r) => r.value && optionValues.some((v) => v.equals(r.value as Fraction)),
  );
}

export function auditQuestion(question: Question, passage?: Passage): AuditOutcome {
  const problems: string[] = [];

  // §34: a sentence-completion item with no visible blank is MALFORMED
  // (complete sentence, nothing missing, possibly no unique answer).
  // Kept in source, hidden from children, queued for author repair.
  if (question.topicId === 'sentences' && !/□|____/.test(question.stem)) {
    return {
      solver: 'relation-label',
      status: 'fail',
      verdict: 'MALFORMED',
      validIndices: [],
      problems: ['no blank in stem; sentence complete; no unique answer'],
    };
  }

  // §52: malformed placeholder equation (operator before the placeholder
  // with no left operand, or a repeated single-unknown placeholder).
  // Both common readings are solved exactly and recorded; the item is
  // hidden and queued, never deleted (§34.2).
  if (isMalformedPlaceholderEquation(question.stem)) {
    const readings = placeholderEquationReadings(question.stem);
    const optionValues = question.options
      .map((o) => Fraction.parse((o.text ?? '').replace('−', '-').trim().replace(/,/g, '')))
      .filter((v): v is NonNullable<typeof v> => Boolean(v));
    const readingNotes = readings.map((r) => {
      const matched =
        r.value && optionValues.some((v) => v.equals(r.value as Fraction));
      return `קריאה אפשרית "${r.label}": □ = ${r.value ? r.value.toString() : 'אין פתרון'} (${matched ? 'מופיע באפשרויות' : 'אינו מופיע באפשרויות'})`;
    });
    return {
      solver: 'placeholder-equation',
      status: 'fail',
      verdict: 'MALFORMED',
      validIndices: [],
      problems: [
        'MALFORMED (§52): placeholder equation as written is not parseable (operator placed before the placeholder, or placeholder repeated)',
        ...readingNotes,
      ],
    };
  }

  if (question.topicId === 'sentences' || question.topicId === 'reading') {
    const label = question.relationLabel;
    if (!label) {
      problems.push('missing stored relation label (stored data incomplete)');
      return {
        solver: 'relation-label',
        status: 'fail',
        verdict: 'UNDERSPECIFIED',
        validIndices: [],
        problems,
      };
    }
    if (question.topicId === 'sentences' && !SENTENCE_LABELS.has(label)) {
      problems.push(`unknown sentence relation label: ${label}`);
      return {
        solver: 'relation-label',
        status: 'fail',
        verdict: 'CONTRADICTORY',
        validIndices: [],
        problems,
      };
    }
    if (question.topicId === 'reading') {
      if (!passage) {
        problems.push('reading question has no passage (stored data incomplete)');
        return {
          solver: 'relation-label',
          status: 'fail',
          verdict: 'UNDERSPECIFIED',
          validIndices: [],
          problems,
        };
      }
      if (label !== 'הבנת הנקרא') {
        problems.push(`unexpected reading label: ${label}`);
        return {
          solver: 'relation-label',
          status: 'fail',
          verdict: 'CONTRADICTORY',
          validIndices: [],
          problems,
        };
      }
      const correctText = question.options[question.correctIndex]?.text ?? '';
      const correctTokens = contentTokens(correctText);
      const passageTokens = contentTokens(passage.text);
      const overlap =
        [...correctTokens].filter((t) => passageTokens.has(t)).length +
        [...contentTokens(question.explanation)].filter((t) => passageTokens.has(t)).length;
      if (correctTokens.size >= 2 && overlap === 0) {
        problems.push('correct option shares no content words with the passage');
        return {
          solver: 'relation-label',
          status: 'fail',
          verdict: 'CONTRADICTORY',
          validIndices: [],
          problems,
        };
      }
    }
    for (const letter of claimedLetters(question.explanation)) {
      if (letter !== LETTERS[question.correctIndex]) {
        problems.push(`explanation claims letter ${letter} but key is ${LETTERS[question.correctIndex]}`);
      }
    }
    const labelVerdict: AuditVerdict = problems.length > 0 ? 'CONTRADICTORY' : 'VALID';
    return {
      solver: 'relation-label',
      status: problems.length > 0 ? 'fail' : 'label-pass',
      verdict: labelVerdict,
      validIndices: [question.correctIndex],
      problems,
    };
  }

  const result = solveQuestion(question, passage);
  if (!result) {
    return {
      solver: 'none',
      status: 'fail',
      verdict: 'UNDERSPECIFIED',
      validIndices: [],
      problems: ['no solver matched this question family (audit incomplete, question kept for repair)'],
    };
  }

  let verdict: AuditVerdict = 'VALID';
  if (result.underspecified) {
    verdict = 'UNDERSPECIFIED';
    problems.push(
      `underspecified: the conditions admit ${result.possibleValues?.length ?? result.validIndices.length} answers (${(result.possibleValues ?? []).join(', ')})`,
    );
    if (result.suggestion) {
      problems.push(`הצעה לתיקון: ${result.suggestion}`);
    }
  } else if (result.validIndices.length === 0) {
    verdict = 'CONTRADICTORY';
    problems.push('solver found no valid option (conditions have no solution among the options)');
  } else if (result.validIndices.length > 1) {
    verdict = 'UNDERSPECIFIED';
    problems.push(
      `ambiguous: solver found ${result.validIndices.length} valid options (${result.validIndices.map((i) => LETTERS[i]).join(', ')}) — add a constraint to make the answer unique`,
    );
  } else if (result.validIndices[0] !== question.correctIndex) {
    verdict = 'CONTRADICTORY';
    problems.push(
      `key mismatch: solver says ${LETTERS[result.validIndices[0]]}, key is ${LETTERS[question.correctIndex]}`,
    );
  }
  checkExplanation(question, result, problems);
  if (verdict === 'VALID' && problems.length > 0) {
    // Explanation contradicts the computed answer: a real error.
    verdict = 'CONTRADICTORY';
  }
  return {
    solver: result.solver,
    status: verdict === 'VALID' ? 'pass' : 'fail',
    verdict,
    validIndices: result.validIndices,
    problems,
    possibleAnswers: result.possibleValues,
  };
}
