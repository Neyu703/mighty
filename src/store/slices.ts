import { withRestorePoint, type RestorePoint } from "../core/restorePoints";
import type { MergeData } from "../core/mergeExercises";
import type { RecordKey } from "../core/stats";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  AppData,
  BodyEntry,
  EntryTargets,
  Exercise,
  Programme,
  RestTimer,
  SetEntry,
  Settings,
  Template,
  Workout,
  WorkoutExercise,
} from "../core/types";
import type { Stopwatch } from "../core/stopwatch";
import type { Photo } from "../core/photos";
import type { ExercisePicture } from "../core/exercisePictures";
import { createSet, movedBlock, toggleSuperset } from "../core/workout";
import { nextPair } from "../core/sides";
import { newId } from "../core/ids";
import { DEFAULT_SETTINGS } from "../core/settings";
import type { SetField } from "../data/measurements";

export const settingsSlice = createSlice({
  name: "settings",
  initialState: DEFAULT_SETTINGS,
  reducers: {
    settingsChanged: (state, action: PayloadAction<Partial<Settings>>) => ({ ...state, ...action.payload }),
  },
});

const byId = <Item extends { id: string }>(items: Item[]): Record<string, Item> =>
  Object.fromEntries(items.map((item) => [item.id, item]));

function collectionSlice<Item extends { id: string }, Name extends string>(name: Name) {
  return createSlice({
    name,
    initialState: {} as Record<string, Item>,
    reducers: {
      saved: (state, action: PayloadAction<Item[]>) => ({ ...state, ...byId(action.payload) }) as typeof state,
      removed: (state, action: PayloadAction<string>) => {
        delete (state as Record<string, unknown>)[action.payload];
      },
      replaced: (_state, action: PayloadAction<Item[]>) => byId(action.payload) as never,
    },
  });
}

export const historySlice = collectionSlice<Workout, "history">("history");
export const templatesSlice = collectionSlice<Template, "templates">("templates");
export const exercisesSlice = collectionSlice<Exercise, "exercises">("exercises");
export const bodySlice = collectionSlice<BodyEntry, "body">("body");
export const photosSlice = collectionSlice<Photo, "photos">("photos");
export const picturesSlice = collectionSlice<ExercisePicture, "pictures">("pictures");
export const programmesSlice = collectionSlice<Programme, "programmes">("programmes");

/** The workout (or template) being edited, and the rest timer that goes with a running workout. */
export interface EditorState {
  workout: Workout | null;
  /** Set while a template is edited instead of a workout. */
  template: Template | null;
  rest: RestTimer | null;
  /** A copy of a finished workout while it is edited. */
  past: Workout | null;
  /** The set being timed. */
  stopwatch: Stopwatch | null;
}

const EMPTY_EDITOR: EditorState = { workout: null, template: null, past: null, rest: null, stopwatch: null };

/** Which of the documents an editor action changes. */
export type Target = "workout" | "template" | "past";

interface EntryRef {
  target: Target;
  entryId: string;
}

const entryOf = (state: EditorState, ref: EntryRef): WorkoutExercise | undefined =>
  state[ref.target]?.exercises.find((entry) => entry.id === ref.entryId);

export const editorSlice = createSlice({
  name: "editor",
  initialState: EMPTY_EDITOR,
  reducers: {
    workoutStarted: (state, action: PayloadAction<Workout>) => {
      state.workout = action.payload;
      state.rest = null;
      state.stopwatch = null;
    },
    workoutClosed: (state) => {
      state.workout = null;
      state.rest = null;
      state.stopwatch = null;
    },
    pastOpened: (state, action: PayloadAction<Workout>) => {
      state.past = action.payload;
    },
    pastClosed: (state) => {
      state.past = null;
    },
    templateOpened: (state, action: PayloadAction<Template>) => {
      state.template = action.payload;
    },
    templateClosed: (state) => {
      state.template = null;
    },
    detailsChanged: (state, action: PayloadAction<{ target: Target; name?: string; notes?: string }>) => {
      const { target, ...changes } = action.payload;
      const document = state[target];
      if (document) {
        Object.assign(document, changes);
      }
    },
    exercisesAdded: (
      state,
      action: PayloadAction<{ target: Target; exerciseIds: string[]; previous: SetEntry[][] }>,
    ) => {
      const { target, exerciseIds, previous } = action.payload;
      state[target]?.exercises.push(
        ...exerciseIds.map((exerciseId, index) => ({
          id: newId(),
          exerciseId,
          notes: "",
          supersetId: null,
          restSeconds: null,
          // Start with as many sets as last time, values filled in by the previous column
          sets: previous[index]?.length
            ? previous[index].map((set) => createSet({ type: set.type, side: set.side, restSeconds: set.restSeconds }))
            : [createSet()],
        })),
      );
    },
    entryRemoved: (state, action: PayloadAction<EntryRef>) => {
      const document = state[action.payload.target];
      if (document) {
        document.exercises = document.exercises.filter((entry) => entry.id !== action.payload.entryId);
      }
    },
    entryRestored: (state, action: PayloadAction<{ target: Target; entry: WorkoutExercise; index: number }>) => {
      const { target, entry, index } = action.payload;
      const list = state[target]?.exercises;
      if (list) {
        const replaced = list.findIndex((item) => item.id === entry.id);
        list.splice(replaced < 0 ? index : replaced, replaced < 0 ? 0 : 1, entry);
      }
    },
    /** Swaps the exercise of an entry, keeping the number and type of sets but none of the values. */
    entryReplaced: (state, action: PayloadAction<EntryRef & { exerciseId: string }>) => {
      const entry = entryOf(state, action.payload);
      if (entry) {
        entry.exerciseId = action.payload.exerciseId;
        entry.sets = entry.sets.map((set) => createSet({ type: set.type, restSeconds: set.restSeconds }));
      }
    },
    entryMoved: (state, action: PayloadAction<EntryRef & { by: -1 | 1 }>) => {
      const list = state[action.payload.target]?.exercises;
      const from = list?.findIndex((entry) => entry.id === action.payload.entryId) ?? -1;
      const to = from + action.payload.by;
      if (list && from >= 0 && to >= 0 && to < list.length) {
        const [moved] = list.splice(from, 1);
        list.splice(to, 0, moved!);
      }
    },
    blockMoved: (state, action: PayloadAction<{ target: Target; from: number; to: number }>) => {
      const document = state[action.payload.target];
      if (document) {
        document.exercises = movedBlock(document.exercises, action.payload.from, action.payload.to);
      }
    },
    entryChanged: (
      state,
      action: PayloadAction<
        EntryRef & { changes: Partial<Pick<WorkoutExercise, "notes" | "restSeconds">> & EntryTargets }
      >,
    ) => {
      const entry = entryOf(state, action.payload);
      if (entry) {
        Object.assign(entry, action.payload.changes);
      }
    },
    supersetToggled: (state, action: PayloadAction<EntryRef>) => {
      const document = state[action.payload.target];
      if (document) {
        const index = document.exercises.findIndex((entry) => entry.id === action.payload.entryId);
        document.exercises = toggleSuperset(document.exercises, index);
      }
    },
    /** `sides` adds a left and a right set, for exercises logged per side. */
    setAdded: (state, action: PayloadAction<EntryRef & { sides?: boolean }>) => {
      const entry = entryOf(state, action.payload);
      if (entry && action.payload.sides) {
        entry.sets.push(...nextPair(entry.sets));
      } else if (entry) {
        const last = entry.sets.at(-1);
        entry.sets.push(createSet(last && { ...last, rpe: null, type: last.type === "warmup" ? "normal" : last.type }));
      }
    },
    setsAppended: (state, action: PayloadAction<EntryRef & { sets: SetEntry[] }>) => {
      entryOf(state, action.payload)?.sets.push(...action.payload.sets);
    },
    /** Puts warm-up sets first, in place of the warm-ups not yet done. */
    warmupAdded: (state, action: PayloadAction<EntryRef & { ramp: { weight: number; reps: number }[] }>) => {
      const entry = entryOf(state, action.payload);
      if (entry) {
        const added = action.payload.ramp.map((values) => createSet({ ...values, type: "warmup" }));
        entry.sets = [...added, ...entry.sets.filter((set) => set.type !== "warmup" || set.done)];
      }
    },
    setChanged: (
      state,
      /** `keep` leaves later sets alone, for values that only repeat what was done last time. */
      action: PayloadAction<EntryRef & { setId: string; changes: Partial<SetEntry>; keep?: boolean }>,
    ) => {
      const set = entryOf(state, action.payload)?.sets.find((item) => item.id === action.payload.setId);
      if (!set) {
        return;
      }
      const before = set.weight;
      Object.assign(set, action.payload.changes);
      if (!action.payload.keep && "weight" in action.payload.changes && set.type === "normal") {
        // A new weight carries on to the following open sets that were still empty or had the old one
        const sets = entryOf(state, action.payload)!.sets;
        for (const later of sets.slice(sets.indexOf(set) + 1)) {
          if (!later.done && later.type === "normal" && (later.weight === null || later.weight === before)) {
            later.weight = set.weight;
          }
        }
      }
    },
    /** One rest for every set of an exercise; null goes back to the default. */
    restForAll: (state, action: PayloadAction<EntryRef & { seconds: number | null }>) => {
      const entry = entryOf(state, action.payload);
      if (entry) {
        entry.restSeconds = action.payload.seconds;
        for (const set of entry.sets) {
          delete set.restSeconds;
        }
      }
    },
    setRemoved: (state, action: PayloadAction<EntryRef & { setId: string }>) => {
      const entry = entryOf(state, action.payload);
      if (entry) {
        entry.sets = entry.sets.filter((set) => set.id !== action.payload.setId);
      }
    },
    setRestored: (state, action: PayloadAction<EntryRef & { set: SetEntry; index: number }>) => {
      entryOf(state, action.payload)?.sets.splice(action.payload.index, 0, action.payload.set);
    },
    restStarted: (state, action: PayloadAction<{ seconds: number; now: number; setId?: string }>) => {
      const { seconds, now, setId } = action.payload;
      state.rest = seconds > 0 ? { endsAt: now + seconds * 1000, totalSeconds: seconds, setId } : null;
    },
    restAdjusted: (state, action: PayloadAction<number>) => {
      if (state.rest) {
        state.rest.endsAt += action.payload * 1000;
        state.rest.totalSeconds = Math.max(1, state.rest.totalSeconds + action.payload);
      }
    },
    restStopped: (state) => {
      state.rest = null;
    },
    stopwatchChanged: (state, action: PayloadAction<Stopwatch | null>) => {
      state.stopwatch = action.payload;
    },
    editorRestored: (_state, action: PayloadAction<EditorState>) => action.payload,
  },
});

/** Which overlays are open; never stored. */
export interface UiState {
  tab: "workout" | "history" | "exercises" | "settings";
  editor: Target | null;
  /** Target that picked exercises are added to. */
  picker: Target | null;
  /** Entry whose exercise the picker replaces; null adds new ones. */
  replacing: string | null;
  exerciseId: string | null;
  /** Tab the exercise screen opens on; null picks one. */
  exerciseTab: "records" | null;
  historyId: string | null;
  /** Finished workout whose template may be brought up to date. */
  templateOfferId: string | null;
  /** Workout whose summary is shown after finishing. */
  summaryId: string | null;
  /** Exercise form: an id to edit, or a proposed name for a new one. */
  form: { id: string | null; name: string } | null;
  toast: Toast | null;
  /** Read out by a screen reader, shown nowhere. */
  announcement: string | null;
  /** Value the keypad is editing. */
  field: ActiveField | null;
  /** Whether the line of the running rest is on screen; the bar at the bottom covers for it otherwise. */
  restInView: boolean;
  /** Exercise to bring into view, e.g. the next one of a superset. */
  jump: { entryId: string; at: number } | null;
}

export interface ActiveField {
  target: Target;
  entryId: string;
  setId: string;
  field: SetField;
}

export type Toast =
  | { kind: "setRemoved"; target: Target; entryId: string; set: SetEntry; index: number }
  | { kind: "entryChanged"; target: Target; entry: WorkoutExercise; index: number; change: "removed" | "replaced" }
  | { kind: "templateRemoved"; template: Template }
  | { kind: "programmeRemoved"; programme: Programme }
  | { kind: "message"; text: string }
  | { kind: "record"; records: RecordKey[] }
  | { kind: "merged"; exercise: Exercise; name: string; before: MergeData };

const INITIAL_UI: UiState = {
  tab: "workout",
  editor: null,
  picker: null,
  replacing: null,
  exerciseId: null,
  exerciseTab: null,
  historyId: null,
  templateOfferId: null,
  summaryId: null,
  form: null,
  toast: null,
  announcement: null,
  field: null,
  restInView: false,
  jump: null,
};

export const uiSlice = createSlice({
  name: "ui",
  initialState: INITIAL_UI,
  reducers: {
    uiChanged: (state, action: PayloadAction<Partial<UiState>>) => ({ ...state, ...action.payload }),
  },
});

export const dataLoaded = (data: AppData) => [
  settingsSlice.actions.settingsChanged(data.settings),
  historySlice.actions.replaced(data.workouts),
  templatesSlice.actions.replaced(data.templates),
  exercisesSlice.actions.replaced(data.customExercises),
  bodySlice.actions.replaced(data.body),
  // Restore points taken by an earlier version have none
  programmesSlice.actions.replaced(data.programmes ?? []),
];

export const restorePointsSlice = createSlice({
  name: "restorePoints",
  initialState: [] as RestorePoint[],
  reducers: {
    taken: (state, action: PayloadAction<RestorePoint>) => withRestorePoint(state, action.payload),
    loaded: (_state, action: PayloadAction<RestorePoint[]>) => action.payload,
  },
});
