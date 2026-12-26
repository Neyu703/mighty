import type { AppDispatch, RootState } from ".";
import { editorSlice, uiSlice, type EntryRef } from "./slices";

/** How long a row or block takes to collapse before it is taken out. */
export const LEAVE_MS = 180;

type Thunk = (dispatch: AppDispatch, getState: () => RootState) => void;

/** Removals still waiting for their row to collapse; kept here, so they outlive the component that asked. */
const pending = new Map<string, ReturnType<typeof setTimeout>>();

const settle =
  (id: string): Thunk =>
  (dispatch, getState) => {
    pending.delete(id);
    dispatch(uiSlice.actions.uiChanged({ leaving: getState().ui.leaving.filter((other) => other !== id) }));
  };

const leaveThen =
  (id: string, remove: Parameters<AppDispatch>[0]): Thunk =>
  (dispatch, getState) => {
    dispatch(uiSlice.actions.uiChanged({ leaving: [...getState().ui.leaving, id] }));
    pending.set(
      id,
      setTimeout(() => {
        dispatch(remove);
        dispatch(settle(id));
      }, LEAVE_MS),
    );
  };

/** Calls off a removal that has not happened yet, so an undo is not overtaken by it. */
export const stay =
  (id: string): Thunk =>
  (dispatch) => {
    if (pending.has(id)) {
      clearTimeout(pending.get(id));
      dispatch(settle(id));
    }
  };

/** Removes an exercise with an offer to undo. Rows already on their way out do not count for its place. */
export const removeEntryLeaving =
  (ref: EntryRef): Thunk =>
  (dispatch, getState) => {
    const staying = getState().editor[ref.target]?.exercises.filter((entry) => !pending.has(entry.id)) ?? [];
    const index = staying.findIndex((entry) => entry.id === ref.entryId);
    const entry = staying[index];
    if (entry) {
      const toast = { kind: "entryChanged", target: ref.target, entry, index, change: "removed" } as const;
      dispatch(uiSlice.actions.uiChanged({ toast }));
      dispatch(leaveThen(entry.id, editorSlice.actions.entryRemoved(ref)));
    }
  };

/** The same for one set of an exercise. */
export const removeSetLeaving =
  (ref: EntryRef, setId: string): Thunk =>
  (dispatch, getState) => {
    const entry = getState().editor[ref.target]?.exercises.find((item) => item.id === ref.entryId);
    const staying = entry?.sets.filter((set) => !pending.has(set.id)) ?? [];
    const index = staying.findIndex((set) => set.id === setId);
    const set = staying[index];
    if (set) {
      dispatch(uiSlice.actions.uiChanged({ toast: { kind: "setRemoved", ...ref, set, index } }));
      dispatch(leaveThen(setId, editorSlice.actions.setRemoved({ ...ref, setId })));
    }
  };
