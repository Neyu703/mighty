import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { KEPT_RESTORE_POINTS, withRestorePoint, type RestorePoint } from "../../src/core/restorePoints";
import { DEFAULT_SETTINGS } from "../../src/core/settings";
import { openDatabase } from "../../src/db/database";
import { connectDatabase } from "../../src/db/persist";
import { createAppStore } from "../../src/store";
import { restorePointsSlice } from "../../src/store/slices";

const point = (id: string): RestorePoint => ({
  id,
  time: 1,
  reason: "import",
  data: { settings: DEFAULT_SETTINGS, workouts: [], templates: [], customExercises: [], body: [], programmes: [] },
});

describe("restore points", () => {
  it("keep only the newest ones", () => {
    const all = ["a", "b", "c", "d"].reduce((list, id) => withRestorePoint(list, point(id)), [] as RestorePoint[]);
    expect(all.map((item) => item.id)).toEqual(["d", "c", "b"]);
    expect(all).toHaveLength(KEPT_RESTORE_POINTS);
  });

  it("survive closing the app", async () => {
    const database = await openDatabase("points");
    const store = createAppStore();
    await connectDatabase(store, database, () => undefined);
    store.dispatch(restorePointsSlice.actions.taken(point("a")));
    await new Promise((resolve) => setTimeout(resolve, 20));
    database.close();

    const reopened = createAppStore();
    await connectDatabase(reopened, await openDatabase("points"), () => undefined);
    expect(reopened.getState().restorePoints.map((item) => item.id)).toEqual(["a"]);
  });
});
