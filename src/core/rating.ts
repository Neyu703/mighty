/** How a finished session felt: two scores and free tags, all optional. */
import type { SessionRating, Workout } from "./types";

export const SCORES = [1, 2, 3, 4, 5] as const;
export const TAG_LENGTH = 24;
const EMPTY: SessionRating = { effort: null, energy: null, tags: [] };

export const ratingOf = (workout: Workout): SessionRating => workout.rating ?? EMPTY;

/** @returns the workout with the changes; a rating without any content is removed */
export function rated(workout: Workout, changes: Partial<SessionRating>): Workout {
  const rating = { ...ratingOf(workout), ...changes };
  const { rating: _previous, ...rest } = workout;
  return rating.effort === null && rating.energy === null && rating.tags.length === 0 ? rest : { ...rest, rating };
}

/** Switches a tag on or off; upper and lower case are the same tag. */
export function toggledTag(tags: readonly string[], tag: string): string[] {
  const clean = tag.trim().slice(0, TAG_LENGTH);
  const same = (other: string) => other.toLowerCase() === clean.toLowerCase();
  if (!clean) {
    return [...tags];
  }
  return tags.some(same) ? tags.filter((other) => !same(other)) : [...tags, clean];
}

/** The suggested tags and every tag used before, each once. */
export function knownTags(suggested: readonly string[], workouts: readonly Workout[]): string[] {
  const used = workouts.flatMap((workout) => ratingOf(workout).tags);
  return [...new Map([...suggested, ...used].map((tag) => [tag.toLowerCase(), tag])).values()];
}
