import { newId } from "./ids";
import type { Exercise, Programme, Template } from "./types";
import { createSet } from "./workout";
import { GOAL_RULES, POOLS, SPLITS, type PlanMuscle, type DaysPerWeek, type TrainingGoal } from "../data/generator";
import { MEASUREMENTS, type SetField } from "../data/measurements";
import type { Equipment, Muscle } from "../data/muscles";

export interface PlanRequest {
  goal: TrainingGoal;
  days: DaysPerWeek;
  equipment: Equipment[];
}

export interface Lifter {
  /** Every exercise the app knows, own ones included. */
  exercises: readonly Exercise[];
  favourites: readonly string[];
  /** Exercises the lifter never wants to see. */
  hidden: readonly string[];
  /** Weekly sets to reach for a muscle. */
  weeklySets(muscle: Muscle): number;
}

export interface GeneratedPlan {
  programme: Programme;
  templates: Template[];
  /** Muscles the split asks for that no exercise is available for. */
  missing: Muscle[];
}

const fieldsOf = (exercise: Exercise): readonly SetField[] => MEASUREMENTS[exercise.measurement].fields;

/** Favourites first, then the pool; only what the equipment allows. */
function candidates(muscle: PlanMuscle, request: PlanRequest, lifter: Lifter): Exercise[] {
  const byId = new Map(lifter.exercises.map((exercise) => [exercise.id, exercise]));
  const favourites = lifter.favourites.filter((id) => {
    const exercise = byId.get(id);
    return exercise?.primary[0] === muscle && !fieldsOf(exercise).includes("distance");
  });
  return [...new Set([...favourites, ...POOLS[muscle]])].flatMap((id) => {
    const exercise = byId.get(id);
    return exercise && request.equipment.includes(exercise.equipment) && !lifter.hidden.includes(id) ? [exercise] : [];
  });
}

/** A programme with its templates, built from the split of the chosen number of days. */
export function generatePlan(request: PlanRequest, lifter: Lifter, name: string): GeneratedPlan {
  const rule = GOAL_RULES[request.goal];
  const split = SPLITS[request.days];
  const slots = split.flatMap((day) => day.muscles);
  const used = new Map<Muscle, number>();
  const missing = new Set<Muscle>();
  const setsOf = (muscle: PlanMuscle): number => {
    const share = Math.round(lifter.weeklySets(muscle) / slots.filter((slot) => slot === muscle).length);
    return Math.min(rule.sets[1], Math.max(rule.sets[0], share));
  };

  const templates = split.flatMap((day): Template[] => {
    const picked: { exercise: Exercise; muscle: PlanMuscle }[] = [];
    for (const muscle of day.muscles) {
      if (lifter.weeklySets(muscle) === 0) {
        continue;
      }
      const free = candidates(muscle, request, lifter).filter(
        (exercise) => !picked.some((other) => other.exercise === exercise),
      );
      // The next one in line each time the muscle comes up again in the week
      const turn = used.get(muscle) ?? 0;
      const exercise = free[turn % free.length];
      if (exercise) {
        picked.push({ exercise, muscle });
        used.set(muscle, turn + 1);
      } else {
        missing.add(muscle);
      }
    }
    if (picked.length === 0) {
      return [];
    }
    return [
      {
        id: newId(),
        name: day.name,
        folder: name,
        notes: "",
        exercises: picked.map(({ exercise, muscle }) => ({
          id: newId(),
          exerciseId: exercise.id,
          notes: "",
          supersetId: null,
          restSeconds: rule.restSeconds,
          sets: Array.from({ length: setsOf(muscle) }, () =>
            createSet(fieldsOf(exercise).includes("reps") ? { reps: rule.reps } : { seconds: rule.seconds }),
          ),
        })),
      },
    ];
  });

  return {
    programme: {
      id: newId(),
      name,
      weeks: rule.weeks,
      // Generated templates carry no weights to raise; the suggestions do that from the history
      step: 0,
      sessions: templates.map((template) => template.id),
      startedAt: null,
      paused: false,
      skipped: 0,
    },
    templates,
    missing: [...missing],
  };
}
