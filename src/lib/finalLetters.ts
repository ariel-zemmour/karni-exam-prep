/**
 * Hebrew final-letter handling for the "building words" game.
 * Tiles store regular forms; the final form is applied automatically
 * when a letter sits at the end of a word.
 */

const TO_FINAL: Record<string, string> = {
  'כ': 'ך',
  'מ': 'ם',
  'נ': 'ן',
  'פ': 'ף',
  'צ': 'ץ',
};

const TO_REGULAR: Record<string, string> = {
  'ך': 'כ',
  'ם': 'מ',
  'ן': 'נ',
  'ף': 'פ',
  'ץ': 'צ',
};

export function toFinal(letter: string): string {
  return TO_FINAL[letter] ?? letter;
}

export function toRegular(letter: string): string {
  return TO_REGULAR[letter] ?? letter;
}

/** Apply the correct final form to the last letter of a word. */
export function applyFinalForms(word: string): string {
  if (!word) return word;
  const chars = Array.from(word);
  for (let i = 0; i < chars.length - 1; i += 1) {
    chars[i] = toRegular(chars[i]);
  }
  const lastIndex = chars.length - 1;
  chars[lastIndex] = toFinal(chars[lastIndex]);
  return chars.join('');
}

/** Build a display word from selected tiles (regular forms). */
export function finalizeFromTiles(tiles: string[]): string {
  return applyFinalForms(tiles.join(''));
}

/** Compare two words ignoring final/form differences. */
export function normalizeWord(word: string): string {
  return Array.from(word)
    .map((ch) => toRegular(ch))
    .join('');
}

export function wordsEqual(a: string, b: string): boolean {
  return normalizeWord(a) === normalizeWord(b);
}

/** True if the letter has a final form. */
export function hasFinalForm(letter: string): boolean {
  return Boolean(TO_FINAL[toRegular(letter)]);
}
