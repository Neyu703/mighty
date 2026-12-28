import { MEASUREMENTS, type Measurement } from "../data/measurements";
import { newId } from "./ids";
import { pausedMs, pausedSince } from "./pauses";
import type { Settings } from "./settings";
import type { SetEntry, Template, Workout, WorkoutExercise } from "./types";

/** A blank set, optionally prefilled from another set. */
export function createSet(from?: Partial<SetEntry>): SetEntry {
  return {
    type: "normal",
    weight: null,
    reps: null,
    distance: null,
    seconds: null,
    rpe: null,
    side: null,
    ...from,
    notes: "",
    done: false,
    doneAt: undefined,
    id: newId(),
  };
}

/** Copies exercises with fresh ids, unticked sets and no RPE, keeping superset grouping. A stand-in becomes the plan. */
export function copyExercises(exercises: WorkoutExercise[]): WorkoutExercise[] {
  return exercises.map(({ standsInFor: _planned, ...entry }) => ({
    ...entry,
    id: newId(),
    sets: entry.sets.map((set) => createSet({ ...set, rpe: null })),
  }));
}

/** Starts a workout, empty or from a template. */
export function createWorkout(name: string, now: number, template?: Template): Workout {
  return {
    id: newId(),
    ...(template && { templateId: template.id }),
    name: template?.name ?? name,
    startedAt: now,
    endedAt: null,
    notes: template?.notes ?? "",
    exercises: template ? copyExercises(template.exercises) : [],
  };
}

/** Rest after a set: its own wins over the exercise's, then the one of the set type, then the default. */
export const restOf = (settings: Settings, own: number | null, set: Pick<SetEntry, "type" | "restSeconds">): number =>
  set.restSeconds ?? own ?? settings.restByType[set.type] ?? settings.restSeconds;

/** Tells whether a set holds the values its measurement needs to be ticked off. */
export function isLoggable(set: SetEntry, measurement: Measurement): boolean {
  const { fields } = MEASUREMENTS[measurement];
  return fields.every((field) => {
    // Extra load is optional, and either distance or time is enough for cardio
    if (field === "weight" && (measurement === "weightedBodyweight" || measurement === "assisted")) {
      return true;
    }
    if (measurement === "distanceDuration") {
      return set.distance !== null || set.seconds !== null;
    }
    return set[field] !== null;
  });
}

/**
 * Ends a workout: unticked sets and exercises without ticked sets are dropped.
 * @returns the finished workout, or null when nothing was ticked off
 */
export function finishWorkout(workout: Workout, now: number): Workout | null {
  const exercises = workout.exercises
    .map((entry) => ({ ...entry, sets: entry.sets.filter((set) => set.done) }))
    .filter((entry) => entry.sets.length > 0);
  return exercises.length > 0 ? { ...workout, exercises, endedAt: now } : null;
}

/**
 * Where a workout that was left running really ended: the last ticked set, if that was longer ago
 * than the idle time. Pauses are no idling. No offer without timestamps.
 */
export function forgottenEnd(workout: Workout, now: number, idleMinutes: number): number | null {
  const times = workout.exercises
    .flatMap((entry) => entry.sets)
    .flatMap((set) => (set.done && set.doneAt !== undefined ? [set.doneAt] : []));
  const last = Math.max(...times);
  if (idleMinutes === 0 || times.length === 0 || pausedSince(workout) !== null) {
    return null;
  }
  return now - last - pausedMs(workout, last, now) >= idleMinutes * 60_000 ? last : null;
}

/**
 * A finished workout after editing: like finishing it, but it keeps its times.
 * @returns null when nothing is ticked off any more
 */
export function finishEdited(workout: Workout): Workout | null {
  const finished = finishWorkout(workout, 0);
  return finished && { ...finished, endedAt: workout.endedAt };
}

/** Turns a finished or running workout into a reusable template. */
export function toTemplate(workout: Workout, id: string = newId()): Template {
  return { id, name: workout.name, notes: workout.notes, exercises: copyExercises(workout.exercises) };
}

/**
 * Links an exercise with the one below into a superset, or removes the link.
 * @returns a new list
 */
export function toggleSuperset(exercises: WorkoutExercise[], index: number): WorkoutExercise[] {
  const current = exercises[index];
  const next = exercises[index + 1];
  if (!current || !next) {
    return exercises;
  }
  const result = exercises.map((entry) => ({ ...entry }));
  const linked = current.supersetId !== null && current.supersetId === next.supersetId;
  if (linked) {
    // Split the group after this exercise; single leftovers lose their id
    const tail = newId();
    for (let position = index + 1; result[position]?.supersetId === current.supersetId; position++) {
      result[position]!.supersetId = tail;
    }
  } else {
    const group = current.supersetId ?? next.supersetId ?? newId();
    const absorbed = next.supersetId;
    result[index]!.supersetId = group;
    result.forEach((entry, position) => {
      if (position === index + 1 || (absorbed !== null && entry.supersetId === absorbed)) {
        entry.supersetId = group;
      }
    });
  }
  return result.map((entry) =>
    entry.supersetId !== null && result.filter((other) => other.supersetId === entry.supersetId).length < 2
      ? { ...entry, supersetId: null }
      : entry,
  );
}

/**
 * Decides whether ticking a set starts the rest timer: inside a superset only the end of a round
 * rests, which is when no later exercise of the group has a set left.
 */
export function restsAfter(exercises: WorkoutExercise[], index: number): boolean {
  const next = nextInSuperset(exercises, index);
  return next === null || exercises.indexOf(next) < index;
}

/**
 * The exercise of the same superset that is up after this one: the next one with a set left, starting
 * over at the top of the group. Null outside a superset or when the others are done.
 */
export function nextInSuperset(exercises: WorkoutExercise[], index: number): WorkoutExercise | null {
  const group = exercises[index]?.supersetId ?? null;
  if (group === null) {
    return null;
  }
  return (
    [...exercises.slice(index + 1), ...exercises.slice(0, index)].find(
      (entry) => entry.supersetId === group && (entry.sets.length === 0 || entry.sets.some((set) => !set.done)),
    ) ?? null
  );
}

/** Exercises as the units that move: a superset stays together. */
export function blocksOf(exercises: WorkoutExercise[]): WorkoutExercise[][] {
  const blocks: WorkoutExercise[][] = [];
  for (const entry of exercises) {
    const block = blocks.at(-1);
    if (block && entry.supersetId !== null && block[0]!.supersetId === entry.supersetId) {
      block.push(entry);
    } else {
      blocks.push([entry]);
    }
  }
  return blocks;
}

/** @returns the list with one block taken out and put back at another position */
export function movedBlock(exercises: WorkoutExercise[], from: number, to: number): WorkoutExercise[] {
  const blocks = blocksOf(exercises);
  const [block] = blocks.splice(from, 1);
  if (block) {
    blocks.splice(to, 0, block);
  }
  return blocks.flat();
}
