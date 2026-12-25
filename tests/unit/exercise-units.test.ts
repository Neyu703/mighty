import { describe, expect, it } from "vitest";
import { inUnit, withUnit } from "../../src/core/units";
import { general } from "../../src/settings/general";
import { createAppStore } from "../../src/store";
import { selectUnitOf } from "../../src/store/selectors";
import { settingsSlice } from "../../src/store/slices";

describe("own unit of an exercise", () => {
  it("is only kept while it differs from the unit of the app", () => {
    expect(withUnit({}, "bench", "lb", "kg")).toEqual({ bench: "lb" });
    expect(withUnit({ bench: "lb", row: "lb" }, "bench", "kg", "kg")).toEqual({ row: "lb" });
  });

  it("drops own steps and bars entered in the other unit", () => {
    const own = { barbell: 2.5 };
    expect(inUnit(own, "kg", "kg")).toBe(own);
    expect(inUnit(own, "lb", "kg")).toEqual({});
  });

  it("reads only units it knows", () => {
    const parse = general.fields.exerciseUnits.parse!;
    expect(parse({ bench: "lb", row: "stone" })).toEqual({ bench: "lb" });
    expect(parse(["lb"])).toBeUndefined();
    expect(parse(null)).toBeUndefined();
    expect(parse("lb")).toBeUndefined();
  });

  it("wins over the unit of the app", () => {
    const store = createAppStore();
    store.dispatch(settingsSlice.actions.settingsChanged({ exerciseUnits: { bench: "lb" } }));
    const unitOf = selectUnitOf(store.getState());
    expect([unitOf("bench"), unitOf("row"), unitOf(undefined)]).toEqual(["lb", "kg", "kg"]);
  });
});
