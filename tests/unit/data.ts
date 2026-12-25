import type { Exercise, SetEntry, Workout, WorkoutExercise } from "../../src/core/types";
import { createSet } from "../../src/core/workout";

export const set = (changes: Partial<SetEntry> = {}): SetEntry => ({ ...createSet(), ...changes });

export const entry = (exerciseId: string, sets: SetEntry[], supersetId: string | null = null): WorkoutExercise => ({
  id: `entry-${exerciseId}`,
  exerciseId,
  notes: "",
  supersetId,
  restSeconds: null,
  sets,
});

export const workout = (id: string, startedAt: number, exercises: WorkoutExercise[]): Workout => ({
  id,
  name: id,
  startedAt,
  endedAt: startedAt + 60_000,
  notes: "",
  exercises,
});

export const bench: Exercise = {
  id: "bench",
  name: "Bench Press (Barbell)",
  equipment: "barbell",
  measurement: "weightReps",
  primary: ["chest"],
  secondary: ["triceps"],
  unilateral: false,
};
