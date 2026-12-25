import { exchangeOf } from "../../src/core/formats/exchange";
import { describe, expect, it } from "vitest";
import { FORMATS, lossesOf } from "../../src/core/formats";
import { repRecordsOf, seriesOf } from "../../src/core/insights";
import { brokenRecords, recordsOf, sessionsOf, workoutVolume } from "../../src/core/stats";
import { entry, set, workout } from "./data";

const full = set({ weight: 80, reps: 5, done: true });
const partial = set({ type: "partial", weight: 120, reps: 8, done: true });
const logged = workout("w", 1, [entry("bench", [full, partial])]);
const sessions = sessionsOf([logged], "bench");

describe("partial reps", () => {
  it("count for volume but set no record and draw no chart point", () => {
    expect(recordsOf(sessions, "weightReps")[0]).toMatchObject({ key: "maxWeight", value: 80 });
    expect(brokenRecords(partial, sessions, [], "weightReps")).toEqual([]);
    expect(seriesOf(sessions, "topWeight")[0]!.value).toBe(80);
    expect(repRecordsOf(sessions).every((record) => record.weight === 80)).toBe(true);
    expect(workoutVolume(logged, () => "weightReps")).toBe(80 * 5 + 120 * 8);
  });

  it("are named as lost by formats that cannot hold them", () => {
    for (const format of Object.values(FORMATS)) {
      expect(
        lossesOf(
          exchangeOf([logged], (id) => id, "kg"),
          format,
        ),
      ).toContain("setTypes");
    }
  });
});
