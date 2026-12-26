import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import type { Backup } from "../../src/core/backup";
import type { RestorePoint } from "../../src/core/restorePoints";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { openDatabase, type Change, type Database } from "../../src/db/database";
import { connectDatabase } from "../../src/db/persist";
import { en } from "../../src/i18n/en";
import { createAppStore, type AppStore } from "../../src/store";
import { historySlice } from "../../src/store/slices";
import { applyImport, restoreBackup } from "../../src/ui/dataTransfer";
import { rollBack } from "../../src/ui/restorePoints";
import { bench, workout } from "./data";

const data = {
  settings: { ...DEFAULT_SETTINGS, unit: "lb" as const },
  workouts: [workout("new", 2, [])],
  templates: [{ id: "t", name: "T", notes: "", exercises: [] }],
  customExercises: [bench],
  body: [{ id: "kg", kind: "weight" as const, time: 1, value: 80 }],
  programmes: [{ id: "p", name: "P", weeks: 4, step: 2.5, sessions: ["t"], startedAt: 1, paused: false, skipped: 0 }],
};
const backup: Backup = {
  app: "gym-tracker",
  version: 1,
  exportedAt: 1,
  ...data,
  pictures: [{ id: "bench", data: "data:," }],
};
const point: RestorePoint = { id: "point", time: 1, reason: "import", data };

/** The three things that bring many changes at once, and what each says when done. */
const transfers = [
  {
    name: "restoring a backup",
    run: (store: AppStore) => store.dispatch(restoreBackup(backup, en)),
    message: en.settings.restoreDone(1),
    workouts: ["new", "old"],
  },
  {
    name: "importing",
    run: (store: AppStore) =>
      store.dispatch(
        applyImport(
          { added: data.workouts, completed: [], unchanged: 0, exercises: [bench], unknown: [], unreadable: 0 },
          en,
        ),
      ),
    message: en.settings.importDone(1, 1, 0),
    workouts: ["new", "old"],
  },
  {
    name: "going back to a restore point",
    run: (store: AppStore) => store.dispatch(rollBack(point, en)),
    message: null,
    workouts: ["new"],
  },
];

/** A database with one workout in it, whose writes from now on go through `write`. */
async function connected(name: string, write: (database: Database, changes: Change[]) => Promise<void>) {
  const database = await openDatabase(name);
  await database.write([{ store: "workouts", put: workout("old", 1, []) }]);
  const store = createAppStore();
  const onError = vi.fn();
  await connectDatabase(store, { ...database, write: (changes) => write(database, changes) }, onError);
  return { database, store, onError };
}

const storedWorkouts = async (database: Database) => (await database.load()).workouts.map((item) => item.id).sort();

describe.each(transfers)("$name", ({ name, run, message, workouts }) => {
  it("is reported once everything is stored, not before", async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    const { database, store } = await connected(`${name} finished`, async (target, changes) => {
      await held;
      await target.write(changes);
    });
    let said: unknown = "nothing yet";
    const running = Promise.resolve(run(store)).then((result) => (said = result));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(said).toBe("nothing yet");
    expect(Object.keys(store.getState().history)).toEqual(["old"]);
    release();
    await running;
    expect(said).toBe(message);
    expect(await storedWorkouts(database)).toEqual(workouts);
    expect(Object.keys(store.getState().history).sort()).toEqual(workouts);
    database.close();
  });

  it("is stored whole when the app is closed right after the first write", async () => {
    let writes = 0;
    const { database, store } = await connected(`${name} interrupted`, async (target, changes) => {
      writes += 1;
      // A closed app writes nothing more
      await (writes === 1 ? target.write(changes) : new Promise<void>(() => {}));
    });
    await run(store);
    const stored = await database.load();
    expect(stored.workouts.map((item) => item.id).sort()).toEqual(workouts);
    expect(stored.restorePoints).toHaveLength(1);
    expect(stored.customExercises).toHaveLength(1);
    database.close();
  });

  it("changes nothing and says so when storing fails", async () => {
    const { database, store, onError } = await connected(`${name} failed`, async () => {
      throw new Error("full");
    });
    const before = store.getState();
    expect(await run(store)).toBe(en.app.saveError);
    expect(store.getState()).toBe(before);
    expect(await storedWorkouts(database)).toEqual(["old"]);
    // Said by the one who asked for it, not a second time by the database
    expect(onError).not.toHaveBeenCalled();
    database.close();
  });
});

describe("storing", () => {
  it("writes nothing of a change set that cannot be stored whole", async () => {
    const database = await openDatabase("whole");
    const uncloneable = { ...workout("bad", 2, []), name: (() => {}) as unknown as string };
    await expect(
      database.write([
        { store: "workouts", put: workout("good", 1, []) },
        { store: "workouts", put: uncloneable },
      ]),
    ).rejects.toThrow();
    expect(await storedWorkouts(database)).toEqual([]);
    database.close();
  });

  it("goes on after a failed transfer", async () => {
    let fail = true;
    const { database, store } = await connected("goes on", async (target, changes) => {
      if (fail) {
        throw new Error("full");
      }
      await target.write(changes);
    });
    await store.dispatch(restoreBackup(backup, en));
    fail = false;
    store.dispatch(historySlice.actions.saved([workout("later", 3, [])]));
    await vi.waitFor(async () => expect(await storedWorkouts(database)).toEqual(["later", "old"]));
    database.close();
  });

  it("applies the changes at once without a database", async () => {
    const store = createAppStore();
    expect(await store.dispatch(restoreBackup(backup, en))).toBe(en.settings.restoreDone(1));
    expect(Object.keys(store.getState().history)).toEqual(["new"]);
  });
});
