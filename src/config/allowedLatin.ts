/**
 * §41 Latin-letter rule, in one place.
 *
 * Allowed: a single Latin letter used as a math variable inside an
 * equation/formula (A, B, x, y, a, b, n, ...). Examples: "A + B = 10",
 * "כמה זה אי ועוד בי שווה 10? כמה שווה אי?".
 *
 * Not allowed: any Latin word of two or more letters anywhere in
 * exam/sheet/game/video text, and any Latin letter outside a formula
 * (for example as a stand-alone word or inside a Hebrew word).
 */
export const ALLOWED_VARIABLE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz' as const;

export function isAllowedVariableLetter(ch: string): boolean {
  return ch.length === 1 && ALLOWED_VARIABLE_LETTERS.includes(ch);
}

/** Remove allowed single-letter variables that sit inside a formula. */
export function stripAllowedVariables(text: string): string {
  return text.replace(/(?<![\p{L}])([A-Za-z])(?![\p{L}])/gu, ' ');
}

/** True if the text contains an English word (2+ Latin letters). */
export function containsEnglishWord(text: string): boolean {
  return /[A-Za-z]{2,}/.test(text);
}

/**
 * True if the text breaks §41: an English word, or a Latin letter
 * outside a formula. Single-letter variables in formulas pass.
 */
export function containsDisallowedLatin(text: string): boolean {
  if (containsEnglishWord(text)) return true;
  return /[A-Za-z]/.test(stripAllowedVariables(text));
}
