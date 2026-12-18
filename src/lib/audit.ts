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
