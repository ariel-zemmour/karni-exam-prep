/**
 * §41 Latin-letter rule. The single source of truth is
 * src/config/allowedLatin.ts; this module re-exports it for existing
 * imports. English words are never allowed in exam/sheet/game/video
 * text; single-letter math variables in formulas are allowed.
 */
export {
  ALLOWED_VARIABLE_LETTERS,
  containsDisallowedLatin,
  containsEnglishWord,
  isAllowedVariableLetter,
  stripAllowedVariables,
} from '../config/allowedLatin';
