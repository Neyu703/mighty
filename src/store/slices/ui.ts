import type { MergeData } from "../../core/mergeExercises";
import type { RecordKey } from "../../core/stats";
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Exercise, Programme, SetEntry, Template, WorkoutExercise } from "../../core/types";
import type { SetField } from "../../data/measurements";
import type { Target } from "./editor";

/** Which overlays are open; never stored. */
export interface UiState {
  tab: "workout" | "history" | "exercises" | "settings";
  editor: Target | null;
  /** Target that picked exercises are added to. */
  picker: Target | null;
  /** Entry whose exercise the picker replaces; null adds new ones. */
  replacing: string | null;
  /** Entry of a template the picker chooses substitutes for. */
  substitutesFor: string | null;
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
  /** Exercises and sets collapsing before they are taken out. */
  leaving: string[];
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
  substitutesFor: null,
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
  leaving: [],
};

export const uiSlice = createSlice({
  name: "ui",
  initialState: INITIAL_UI,
  reducers: {
    uiChanged: (state, action: PayloadAction<Partial<UiState>>) => ({ ...state, ...action.payload }),
  },
});
