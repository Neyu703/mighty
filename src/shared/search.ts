/** How every search of the app reads what was typed: spelling variants are the same, small typos are forgiven. */

const UMLAUTS: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };

/** The words of a text without case, accents, hyphens and brackets; "ü" and "ue" are the same. */
export function wordsOf(text: string): string[] {
  return (
    text
      .normalize("NFC")
      .toLowerCase()
      .replace(/[äöüß]/g, (letter) => UMLAUTS[letter]!)
      .normalize("NFD")
      .replace(/[\u0300-\u036f'’]/g, "")
      .match(/[\p{L}\p{N}]+/gu) ?? []
  );
}

/** Short words have too many neighbours to guess at. */
export const typosAllowed = (word: string): number =>
  // Another number is another number, not a typo
  /\d/.test(word) ? 0 : word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0;

/**
 * Wrong, missing, extra or swapped letters between a typed word and the beginning of another one, so a
 * word that is not finished yet counts as well.
 */
export function typosIn(word: string, target: string): number {
  let beforeLast: number[] = [];
  let last = Array.from({ length: target.length + 1 }, (_, index) => index);
  for (let row = 1; row <= word.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= target.length; column += 1) {
      const same = word[row - 1] === target[column - 1];
      let cost = Math.min(last[column]! + 1, current[column - 1]! + 1, last[column - 1]! + (same ? 0 : 1));
      if (row > 1 && column > 1 && word[row - 1] === target[column - 2] && word[row - 2] === target[column - 1]) {
        cost = Math.min(cost, beforeLast[column - 2]! + 1);
      }
      current.push(cost);
    }
    beforeLast = last;
    last = current;
  }
  return Math.min(...last);
}

/** Each word of a name joined with all that follow, so "pullup" and "pull-up" begin the same way. */
export const joinedFrom = (name: string[]): string[] => name.map((_, index) => name.slice(index).join(""));

/** Searches as typed, and only when that finds nothing once more with typos forgiven. */
export function searchLenient<Found>(search: (typos: boolean) => Found[]): Found[] {
  const asTyped = search(false);
  return asTyped.length > 0 ? asTyped : search(true);
}

/**
 * Whether a text contains a query. As typed, it has to appear as a whole; with typos, each of its words has to
 * be close to one of the text.
 */
export function textMatcher(query: string, typos: boolean): (text: string) => boolean {
  const needle = query.trim().toLowerCase();
  const words = wordsOf(query);
  const phrase = words.join(" ");
  const close = (word: string, text: string[]) =>
    text.some((other) => other.includes(word) || typosIn(word, other) <= typosAllowed(word)) ||
    joinedFrom(text).some((other) => other.startsWith(word));
  const matches = (text: string): boolean => {
    if (text.toLowerCase().includes(needle)) {
      return true;
    }
    const own = wordsOf(text);
    return words.length > 0 && (typos ? words.every((word) => close(word, own)) : own.join(" ").includes(phrase));
  };
  // The same names come up in every workout
  const known = new Map<string, boolean>();
  return (text) => {
    const found = known.get(text) ?? matches(text);
    known.set(text, found);
    return found;
  };
}
