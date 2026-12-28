/**
 * A template as text that can be passed on: the content of a file, or packed into the fragment of a
 * link, which browsers never send to a server. Everything read here is untrusted.
 */
import { MEASUREMENT_IDS, RPE_VALUES, SET_TYPES } from "../data/measurements";
import { EQUIPMENT, MUSCLES } from "../data/muscles";
import { newId } from "./ids";
import type { EntryTargets, Exercise, SetEntry, Template, WorkoutExercise } from "./types";
import { createSet } from "./workout";

const APP = "mighty-template";
export const LINK_KEY = "template";
/** Far more than any real routine; keeps a hostile input from freezing the page. */
const LIMITS = { text: 200_000, name: 80, notes: 500, entries: 60, sets: 60, substitutes: 20, exercises: 200 };

export interface SharedTemplate {
  template: Template;
  /** The exercises the template uses that are not built in. */
  exercises: Exercise[];
}

export function writeTemplate(template: Template, own: Exercise[]): string {
  const used = new Set(template.exercises.flatMap((entry) => [entry.exerciseId, ...(entry.substitutes ?? [])]));
  const exercises = own.filter((exercise) => used.has(exercise.id)).map(({ image: _image, ...rest }) => rest);
  return JSON.stringify({ app: APP, version: 1, template, exercises });
}

export function templateLink(text: string, base: string): string {
  const bytes = new TextEncoder().encode(text);
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  const code = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  return `${base}#${LINK_KEY}=${code}`;
}

/** @returns the text behind a link or its fragment, or the input itself when it is not one */
function unpacked(input: string): string {
  const code = new RegExp(`#${LINK_KEY}=([A-Za-z0-9_-]+)`).exec(input)?.[1];
  if (!code) {
    return input;
  }
  const binary = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

type Loose = Record<string, unknown>;

const record = (value: unknown): Loose => {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("not an object");
  }
  return value as Loose;
};

const list = (value: unknown, limit: number): Loose[] => {
  if (!Array.isArray(value) || value.length > limit) {
    throw new Error("not a list");
  }
  return value.map(record);
};

const text = (value: unknown, limit: number): string => (typeof value === "string" ? value.slice(0, limit) : "");

const required = (value: unknown, limit: number): string => {
  const result = text(value, limit).trim();
  if (!result) {
    throw new Error("missing text");
  }
  return result;
};

const amount = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;

function oneOf<Value extends string>(values: readonly Value[], value: unknown): Value {
  if (!values.includes(value as Value)) {
    throw new Error("unknown value");
  }
  return value as Value;
}

const readSet = (set: Loose): SetEntry =>
  createSet({
    type: oneOf(SET_TYPES, set.type),
    weight: amount(set.weight),
    reps: amount(set.reps),
    distance: amount(set.distance),
    seconds: amount(set.seconds),
    rpe: amount(set.rpe),
    ...(set.type === "backoff" && { share: amount(set.share) }),
    side: set.side === "left" || set.side === "right" ? set.side : null,
  });

/** Only targets that are set end up on the entry, so templates without them stay as they were. */
function readTargets(entry: Loose): EntryTargets {
  const reps = (value: unknown) => (typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null);
  const minReps = reps(entry.minReps);
  const maxReps = reps(entry.maxReps);
  const targetRpe = RPE_VALUES.find((value) => value === entry.targetRpe);
  return { ...(minReps && { minReps }), ...(maxReps && { maxReps }), ...(targetRpe && { targetRpe }) };
}

/** Unlike the exercise itself, a substitute nobody knows is no reason to refuse the template. */
function readSubstitutes(value: unknown, ids: Map<string, string>): Pick<WorkoutExercise, "substitutes"> {
  const known = Array.isArray(value) ? value.slice(0, LIMITS.substitutes).flatMap((id) => ids.get(id) ?? []) : [];
  return known.length > 0 ? { substitutes: [...new Set(known)] } : {};
}

const readExercise = (exercise: Loose): Exercise => ({
  id: required(exercise.id, LIMITS.name),
  name: required(exercise.name, LIMITS.name),
  equipment: oneOf(EQUIPMENT, exercise.equipment),
  measurement: oneOf(MEASUREMENT_IDS, exercise.measurement),
  primary: MUSCLES.filter((muscle) => (exercise.primary as unknown[] | undefined)?.includes(muscle)),
  secondary: MUSCLES.filter((muscle) => (exercise.secondary as unknown[] | undefined)?.includes(muscle)),
  unilateral: exercise.unilateral === true,
});

/**
 * Reads a shared template and fits it to what is already here: an own exercise with the same id, or
 * the same name and measurement, is used instead of adding a second one.
 * @returns the template under a new id with the exercises still to be added, or null for anything broken
 */
export function readTemplate(input: string, known: Exercise[]): SharedTemplate | null {
  try {
    const source = unpacked(input.trim());
    if (source.length > LIMITS.text) {
      return null;
    }
    const file = record(JSON.parse(source));
    if (file.app !== APP || file.version !== 1) {
      return null;
    }
    const template = record(file.template);
    const added: Exercise[] = [];
    const ids = new Map(known.map((exercise) => [exercise.id, exercise.id]));
    for (const exercise of list(file.exercises, LIMITS.exercises).map(readExercise)) {
      const same = known.find(
        (item) =>
          item.id === exercise.id ||
          (item.measurement === exercise.measurement && item.name.toLowerCase() === exercise.name.toLowerCase()),
      );
      ids.set(exercise.id, same?.id ?? exercise.id);
      if (!same) {
        added.push(exercise);
      }
    }
    const supersets = new Map<unknown, string>();
    const exercises = list(template.exercises, LIMITS.entries).map((entry): WorkoutExercise => {
      const exerciseId = ids.get(required(entry.exerciseId, LIMITS.name));
      if (!exerciseId) {
        throw new Error("unknown exercise");
      }
      if (typeof entry.supersetId === "string" && !supersets.has(entry.supersetId)) {
        supersets.set(entry.supersetId, newId());
      }
      return {
        id: newId(),
        exerciseId,
        notes: text(entry.notes, LIMITS.notes),
        supersetId: supersets.get(entry.supersetId) ?? null,
        restSeconds: amount(entry.restSeconds),
        ...readTargets(entry),
        ...readSubstitutes(entry.substitutes, ids),
        sets: list(entry.sets, LIMITS.sets).map(readSet),
      };
    });
    return {
      template: {
        id: newId(),
        name: required(template.name, LIMITS.name),
        notes: text(template.notes, LIMITS.notes),
        exercises,
      },
      exercises: added,
    };
  } catch {
    return null;
  }
}
