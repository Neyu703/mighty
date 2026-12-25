import { describe, expect, it } from "vitest";
import { FORMATS, lossesOf } from "../../src/core/formats";
import { general } from "../../src/settings/general";
import { createAppStore } from "../../src/store";
import { selectFieldsOf } from "../../src/store/selectors";
import { settingsSlice } from "../../src/store/slices";
import { entry, set, workout } from "./data";

describe("machine readings of cardio", () => {
  it("are inputs only where switched on", () => {
    const store = createAppStore();
    store.dispatch(settingsSlice.actions.settingsChanged({ cardioFields: { bike: ["level"] } }));
    const fieldsOf = selectFieldsOf(store.getState());
    expect(fieldsOf("bike", "distanceDuration")).toEqual(["distance", "seconds", "level"]);
    expect(fieldsOf("row", "distanceDuration")).toEqual(["distance", "seconds"]);
    expect(fieldsOf("bike", "reps")).toEqual(["reps"]);
  });

  it("are read without unknown entries", () => {
    const parse = general.fields.cardioFields.parse!;
    expect(parse({ bike: ["calories", "watts", "level"], row: ["watts"], ski: 3 })).toEqual({
      bike: ["level", "calories"],
    });
    expect(parse(null)).toBeUndefined();
    expect(parse([])).toBeUndefined();
    expect(parse("level")).toBeUndefined();
  });

  it("are named as lost before an export", () => {
    const logged = [workout("a", 1, [entry("bike", [{ ...set(), level: 12 }])])];
    for (const format of Object.values(FORMATS).filter((item) => item.writer)) {
      expect(lossesOf(logged, format)).toContain("cardioExtras");
      expect(lossesOf([workout("b", 1, [entry("bike", [set()])])], format)).not.toContain("cardioExtras");
    }
  });
});
