import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { openDatabase, type Database } from "../../src/db/database";
import { connectDatabase, diffState } from "../../src/db/persist";
import { createAppStore } from "../../src/store";
import {
  selectExerciseMap,
  selectExercises,
  selectTemplates,
  selectRecent,
  selectWorkouts,
} from "../../src/store/selectors";
import {
  bodySlice,
  editorSlice,
  exercisesSlice,
  historySlice,
  settingsSlice,
  templatesSlice,
  uiSlice,
} from "../../src/store/slices";
import { CATALOGUE } from "../../src/data/catalogue";
import { bench, entry, set, workout } from "./data";

const editor = editorSlice.actions;

describe("editor", () => {
  it("edits a running workout", () => {
    const store = createAppStore();
    const get = () => store.getState().editor.workout!;
    const ref = () => ({ target: "workout" as const, entryId: get().exercises[0]!.id });
    store.dispatch(editor.workoutStarted(workout("w", 1, [])));
    store.dispatch(
      editor.exercisesAdded({ target: "workout", exerciseIds: ["a", "b"], previous: [[set({ type: "warmup" })], []] }),
    );
    expect(get().exercises.map((item) => item.sets[0]!.type)).toEqual(["warmup", "normal"]);
    store.dispatch(editor.detailsChanged({ target: "workout", name: "Legs" }));
    store.dispatch(editor.entryChanged({ ...ref(), changes: { notes: "n" } }));
    store.dispatch(editor.setAdded(ref()));
    const [first, second] = get().exercises[0]!.sets;
    expect(second!.type).toBe("normal");
    store.dispatch(editor.setChanged({ ...ref(), setId: first!.id, changes: { weight: 5, type: "drop" } }));
    store.dispatch(editor.setRemoved({ ...ref(), setId: first!.id }));
    store.dispatch(editor.setRestored({ ...ref(), set: first!, index: 0 }));
    expect(get().exercises[0]!.sets).toHaveLength(2);
    store.dispatch(editor.supersetToggled(ref()));
    expect(get().exercises[0]!.supersetId).not.toBeNull();
    store.dispatch(editor.entryMoved({ ...ref(), by: 1 }));
    expect(get().exercises[1]!.exerciseId).toBe("a");
    store.dispatch(editor.entryMoved({ ...ref(), by: -1 }));
    store.dispatch(editor.entryRemoved(ref()));
    expect(get()).toMatchObject({ name: "Legs" });
    expect(get().exercises).toHaveLength(1);
    store.dispatch(editor.setRemoved({ ...ref(), setId: get().exercises[0]!.sets[0]!.id }));
    store.dispatch(editor.setAdded(ref()));
    expect(get().exercises[0]!.sets).toHaveLength(2);
  });

  it("ignores actions without a document or entry", () => {
    const store = createAppStore();
    const before = store.getState().editor;
    const ref = { target: "template" as const, entryId: "x" };
    for (const action of [
      editor.detailsChanged({ target: "template", name: "x" }),
      editor.exercisesAdded({ target: "template", exerciseIds: ["a"], previous: [] }),
      editor.entryRemoved(ref),
      editor.entryMoved({ ...ref, by: 1 }),
      editor.entryChanged({ ...ref, changes: {} }),
      editor.supersetToggled(ref),
      editor.setAdded(ref),
      editor.setChanged({ ...ref, setId: "s", changes: {} }),
      editor.setRemoved({ ...ref, setId: "s" }),
      editor.setRestored({ ...ref, set: set(), index: 0 }),
      editor.restAdjusted(15),
    ]) {
      store.dispatch(action);
    }
    expect(store.getState().editor).toEqual(before);
  });

  it("runs the rest timer and templates", () => {
    const store = createAppStore();
    store.dispatch(editor.restStarted({ seconds: 60, now: 1000 }));
    store.dispatch(editor.restAdjusted(15));
    expect(store.getState().editor.rest).toEqual({ endsAt: 76_000, totalSeconds: 75 });
    store.dispatch(editor.restStarted({ seconds: 0, now: 1 }));
    const watch = { entryId: "e", setId: "s", startedAt: 1, goal: null };
    store.dispatch(editor.stopwatchChanged(watch));
    expect(store.getState().editor.stopwatch).toEqual(watch);
    expect(store.getState().editor.rest).toBeNull();
    store.dispatch(editor.restStopped());
    store.dispatch(editor.templateOpened({ id: "t", name: "T", notes: "", exercises: [] }));
    store.dispatch(editor.templateClosed());
    store.dispatch(editor.workoutClosed());
    expect(store.getState().editor.template).toBeNull();
  });
});

describe("selectors", () => {
  it("combines catalogue and own exercises and sorts", () => {
    const store = createAppStore();
    store.dispatch(exercisesSlice.actions.saved([bench]));
    store.dispatch(
      historySlice.actions.saved([workout("a", 1, [entry("bench", [])]), workout("b", 2, [entry("bench", [])])]),
    );
    store.dispatch(
      templatesSlice.actions.saved([
        { id: "z", name: "Z", notes: "", exercises: [] },
        { id: "y", name: "A", notes: "", exercises: [] },
      ]),
    );
    const state = store.getState();
    expect(selectExercises(state)).toHaveLength(CATALOGUE.length + 1);
    expect(selectExerciseMap(state).get("bench")).toEqual(bench);
    expect(selectWorkouts(state).map((item) => item.id)).toEqual(["b", "a"]);
    expect(selectTemplates(state)[0]!.name).toBe("A");
    expect(selectRecent(state)).toEqual(["bench"]);
    store.dispatch(uiSlice.actions.uiChanged({ tab: "history" }));
    expect(store.getState().ui.tab).toBe("history");
  });
});

describe("persistence", () => {
  it("restores everything after a restart, including the running workout", async () => {
    const database = await openDatabase("test");
    const store = createAppStore();
    await connectDatabase(store, database, () => {
      throw new Error("unexpected");
    });
    store.dispatch(settingsSlice.actions.settingsChanged({ unit: "lb" }));
    store.dispatch(historySlice.actions.saved([workout("a", 1, []), workout("b", 2, [])]));
    store.dispatch(historySlice.actions.removed("a"));
    store.dispatch(templatesSlice.actions.saved([{ id: "t", name: "T", notes: "", exercises: [] }]));
    store.dispatch(exercisesSlice.actions.saved([bench]));
    store.dispatch(bodySlice.actions.saved([{ id: "kg", kind: "weight", time: 1, value: 80 }]));
    store.dispatch(editor.workoutStarted(workout("running", 3, [])));
    store.dispatch(uiSlice.actions.uiChanged({ tab: "history" }));
    // Writes run one after another in the background: once the last change is stored, all of them are
    await vi.waitFor(async () => expect((await database.load()).editor?.workout?.id).toBe("running"));
    database.close();

    const reopened = await openDatabase("test", indexedDB);
    const restored = createAppStore();
    await connectDatabase(restored, reopened, () => undefined);
    const state = restored.getState();
    expect(state.settings.unit).toBe("lb");
    expect(Object.keys(state.history)).toEqual(["b"]);
    expect(Object.keys(state.templates)).toEqual(["t"]);
    expect(Object.keys(state.exercises)).toEqual(["bench"]);
    expect(state.body.kg?.value).toBe(80);
    expect(state.editor.workout?.id).toBe("running");
    reopened.close();
  });

  it("reports failed writes", async () => {
    const onError = vi.fn();
    const broken: Database = {
      load: async () => ({ workouts: [], templates: [], customExercises: [], body: [], programmes: [] }),
      write: async () => Promise.reject(new Error("full")),
      close: () => undefined,
    };
    const store = createAppStore();
    await connectDatabase(store, broken, onError);
    store.dispatch(settingsSlice.actions.settingsChanged({ sound: false }));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(onError).toHaveBeenCalledOnce();
  });

  it("rejects an aborted transaction and lets a newer version in", async () => {
    const database = await openDatabase("abort");
    const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(function (this: IDBObjectStore) {
      this.transaction.abort();
      return {} as IDBRequest<IDBValidKey>;
    });
    await expect(database.write([{ key: "settings", value: createAppStore().getState().settings }])).rejects.toBeNull();
    spy.mockRestore();
    await new Promise<void>((resolve) => {
      indexedDB.open("abort", 99).onsuccess = () => resolve();
    });
  });

  it("upgrades a database of the first version without losing data", async () => {
    await new Promise<void>((resolve) => {
      const request = indexedDB.open("first", 1);
      request.onupgradeneeded = () => {
        for (const name of ["workouts", "templates", "exercises"]) {
          request.result.createObjectStore(name, { keyPath: "id" });
        }
        request.result.createObjectStore("keyValue");
        request.transaction!.objectStore("workouts").put(workout("kept", 1, []));
      };
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
    });
    const database = await openDatabase("first");
    const loaded = await database.load();
    expect(loaded.workouts.map((item) => item.id)).toEqual(["kept"]);
    expect(loaded.body).toEqual([]);
    database.close();
  });

  it("rejects a database written by a newer version", async () => {
    await new Promise<void>((resolve) => {
      indexedDB.open("newer", 99).onsuccess = (event) => {
        (event.target as IDBOpenDBRequest).result.close();
        resolve();
      };
    });
    await expect(openDatabase("newer")).rejects.toBeDefined();
  });

  it("writes nothing for an unchanged state", () => {
    const state = createAppStore().getState();
    expect(diffState(state, state)).toEqual([]);
  });
});
