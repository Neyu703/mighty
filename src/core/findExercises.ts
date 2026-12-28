/** The search of the exercise list: forgiving about spelling, and the best match first. */
import { BASICS, EQUIPMENT_WORDS, MUSCLE_WORDS, SLANG } from "../data/exerciseSlang";
import { joinedFrom, typosAllowed, typosIn, wordsOf } from "../shared/search";
import type { Exercise } from "./types";

/** How well one typed word fits, the smaller the better; a typo adds its number of wrong letters. */
const WHOLE_NAME = 0;
const WORD_START = 1;
/** In the middle of a word, or across two of them. */
const INSIDE = 2;
const SHORT_FORM = 3;
/** The name says nothing of it, but the muscle or the equipment does. */
const TOPIC = 4;
const TYPO = 5;

interface Indexed {
  names: string[][];
  /** Every word of a name joined with those after it, each text once. */
  joined: string[];
  topics: string[];
}

const namesOf = (exercise: Exercise): string[][] =>
  [exercise.name, exercise.englishName, exercise.germanName, ...(exercise.aliases ?? [])].flatMap((name) =>
    name ? [wordsOf(name)] : [],
  );

const topicsOf = ({ primary, equipment }: Exercise): string[] =>
  wordsOf([...primary.map((muscle) => MUSCLE_WORDS[muscle]), EQUIPMENT_WORDS[equipment]].join(" "));

/** Exercises are never changed in place, so their words are worked out once. */
const known = new WeakMap<Exercise, Indexed>();
function indexed(exercise: Exercise): Indexed {
  let words = known.get(exercise);
  if (!words) {
    const names = namesOf(exercise);
    words = { names, joined: [...new Set(names.flatMap(joinedFrom))], topics: topicsOf(exercise) };
    known.set(exercise, words);
  }
  return words;
}

/** Without the ending of a plural; German ones only of longer words, or "Arme" would be any single arm. */
const singular = (word: string): string => word.replace(word.length >= 6 ? /(en|[ens])$/ : /(?<=...)s$/, "");

const TOPIC_WORDS = wordsOf([...Object.values(MUSCLE_WORDS), ...Object.values(EQUIPMENT_WORDS)].join(" "));

/** Two letters have to be the whole word, such as "Po". */
const isTopic = (word: string, topics: string[]): boolean =>
  topics.some((topic) => (word.length > 2 ? topic.startsWith(word) : topic === word));

function fitOf(word: string, words: Indexed, typos: boolean): number | null {
  const { names, joined, topics } = words;
  const begins = (start: string) => names.some((name) => name.some((text) => text.startsWith(start)));
  if (begins(word) || begins(singular(word))) {
    return WORD_START;
  }
  const meant = SLANG[word];
  if (meant !== undefined) {
    // "bb" is in the middle of "dumbbell", but never means it
    return meant.split(" ").every((part) => fitOf(part, words, false) !== null) ? SHORT_FORM : null;
  }
  if (joined.some((text) => text.startsWith(word))) {
    return INSIDE;
  }
  if (isTopic(word, TOPIC_WORDS)) {
    // "Rücken" is in the middle of "Bankdrücken" in the same way
    return isTopic(word, topics) ? TOPIC : null;
  }
  if (names.some((name) => name.some((text) => text.includes(word)))) {
    return INSIDE;
  }
  const allowed = typos ? typosAllowed(word) : 0;
  if (allowed === 0) {
    return null;
  }
  const wrong = joined.flatMap((text) => {
    // More of a longer text would only add letters that count as missing
    const count = typosIn(word, text.slice(0, word.length + allowed));
    // The first letter is the one people get right, so another one is probably another word
    return count <= allowed ? [count + (text[0] === word[0] ? 0 : 1)] : [];
  });
  return wrong.length > 0 ? TYPO + Math.min(...wrong) : null;
}

/** How forgiving a search is: as typed, with typos, or with words that do not fit at all. */
type Stage = "typed" | "typos" | "some";

/** The fit of a whole query: words left out count first, then its worst word, then all of them together. */
function rankOf(query: string[], exercise: Exercise, stage: Stage): number[] | null {
  const words = indexed(exercise);
  if (words.names.some((name) => name.join("") === query.join(""))) {
    return [0, WHOLE_NAME, 0];
  }
  const fits = query.flatMap((word) => fitOf(word, words, stage !== "typed") ?? []);
  const missing = query.length - fits.length;
  return missing > 0 && (stage !== "some" || fits.length === 0)
    ? null
    : [missing, Math.max(...fits), fits.reduce((total, fit) => total + fit, 0)];
}

const placeIn = (ids: readonly string[], id: string): number => {
  const place = ids.indexOf(id);
  return place < 0 ? ids.length : place;
};

export interface FoundExercises {
  exercises: Exercise[];
  /** Every word was found as it was typed; otherwise these are only the closest ones. */
  exact: boolean;
}

/**
 * The exercises a query means, the best match first. Of equally good ones, favourites lead, then the last
 * trained and the most common lifts. Typos, and then words that fit nothing, are only forgiven when there
 * is nothing else to show.
 * @param recent ids, the last trained first
 */
export function findExercises(
  exercises: Exercise[],
  query: string,
  favourites: readonly string[],
  recent: readonly string[],
): FoundExercises {
  const words = wordsOf(query);
  const search = (stage: Stage) =>
    exercises.flatMap((exercise) => {
      const rank = rankOf(words, exercise, stage);
      return rank
        ? [
            {
              exercise,
              order: [
                ...rank,
                favourites.includes(exercise.id) ? 0 : 1,
                placeIn(recent, exercise.id),
                placeIn(BASICS, exercise.id),
              ],
            },
          ]
        : [];
    });
  const stages: Stage[] = ["typed", "typos", "some"];
  for (const stage of stages) {
    const found = search(stage);
    if (found.length > 0) {
      found.sort((first, second) => {
        const differs = first.order.findIndex((value, index) => value !== second.order[index]);
        return differs < 0 ? 0 : first.order[differs]! - second.order[differs]!;
      });
      return { exercises: found.map(({ exercise }) => exercise), exact: stage === "typed" };
    }
  }
  return { exercises: [], exact: true };
}
