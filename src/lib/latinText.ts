/**
 * §31.4 corrected Latin-letter rule: in exam content, a single Latin
 * letter used as a math variable (A, B, x, y…) inside an equation is
 * allowed; English-chapter items are exempt entirely. Everything else
 * Latin in Hebrew exam text fails. Interface strings remain
 * Hebrew-only (checked separately on the i18n dictionaries).
 */
export function stripAllowedVariables(text: string): string {
  return text.replace(/(?<![\p{L}])([A-Za-z])(?![\p{L}])/gu, ' ');
}

export function containsDisallowedLatin(text: string): boolean {
  return /[A-Za-z]/.test(stripAllowedVariables(text));
}
