import { createHash } from 'node:crypto';

/**
 * §60.5 similarity guard (no reference text in the product).
 *
 * The fingerprint file of reference 8-word shingles lives OUTSIDE the
 * product source (agent workspace only, never committed). This module
 * only hashes text into shingles and measures overlap — it contains
 * no reference wording itself.
 */

export const SHINGLE_WORDS = 8;
/** §60.5: overlap above this fraction of an item's shingles fails. */
export const SIMILARITY_LIMIT = 0.3;

export function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function shingleHash(shingle: string): string {
  return createHash('sha256').update(shingle).digest('hex').slice(0, 16);
}

/** Hashed 8-word shingles of a text (rolling, order-preserving). */
export function shingleHashes(text: string): string[] {
  const words = normalizeWords(text);
  if (words.length < SHINGLE_WORDS) return [];
  const hashes: string[] = [];
  for (let i = 0; i + SHINGLE_WORDS <= words.length; i += 1) {
    hashes.push(shingleHash(words.slice(i, i + SHINGLE_WORDS).join(' ')));
  }
  return hashes;
}

/** Fraction of `itemText`'s shingles that appear in the fingerprint set. */
export function similarityOverlap(
  itemText: string,
  referenceShingles: ReadonlySet<string>,
): number {
  const hashes = shingleHashes(itemText);
  if (hashes.length === 0) return 0;
  const hits = hashes.filter((h) => referenceShingles.has(h)).length;
  return hits / hashes.length;
}

export function itemTextOf(item: {
  stem: string;
  options: { text?: string }[];
}): string {
  return [item.stem, ...item.options.map((o) => o.text ?? '')].join('\n');
}
