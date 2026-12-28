import { describe, expect, it } from "vitest";
import { inGerman } from "../../src/core/exerciseNames";
import { findExercises } from "../../src/core/findExercises";
import type { Exercise } from "../../src/core/types";
import { wordsOf } from "../../src/shared/search";
import { CATALOGUE } from "../../src/data/catalogue";
import { BASICS, EQUIPMENT_WORDS, MUSCLE_WORDS, SLANG } from "../../src/data/exerciseSlang";
import { EQUIPMENT, MUSCLES } from "../../src/data/muscles";
import { equipment as equipmentTexts } from "../../src/i18n/sections/equipment";
import { muscles as muscleTexts } from "../../src/i18n/sections/muscles";

const german = CATALOGUE.map((exercise) => inGerman(exercise, exercise.name));
const ids = (query: string, exercises = CATALOGUE, favourites: string[] = [], recent: string[] = []) =>
  findExercises(exercises, query, favourites, recent).exercises.map(({ id }) => id);

describe("the exercise search", () => {
  it.each([
    ["rdl", "romanian-deadlift-barbell"],
    ["ohp", "overhead-press-barbell"],
    ["db bench", "bench-press-dumbbell"],
    ["kh bankdrücken", "bench-press-dumbbell"],
    ["benhc", "bench-press-barbell"],
    ["latzg", "lat-pulldown-cable"],
    ["pullup", "pull-up"],
    ["pull-up", "pull-up"],
    ["facepull", "face-pull-cable"],
    ["bankdruecken", "bench-press-barbell"],
    ["bankdrucken", "bench-press-barbell"],
    ["squats", "squat-barbell"],
    ["dips", "chest-dip"],
    ["rows", "bent-over-row-barbell"],
    ["kreuzhebn", "deadlift-barbell"],
    ["kreuhze", "deadlift-barbell"],
    ["tbar", "t-bar-row"],
    ["farmers walk", "farmer-s-walk-dumbbell"],
    ["sz curl", "ez-bar-curl"],
    ["bankdrücken kurzhantel", "bench-press-dumbbell"],
    ["kurzhantel bankdrücken", "bench-press-dumbbell"],
    ["schrägbank kh", "incline-bench-press-dumbbell"],
    ["schulterdrüken", "overhead-press-barbell"],
    ["klimzug", "pull-up"],
    ["liegestütze", "push-up"],
    ["beinpreße", "leg-press"],
    ["military", "overhead-press-barbell"],
    ["bizeps kabel", "bicep-curl-cable"],
    ["brust kabel", "bench-press-cable"],
    ["waden", "standing-calf-raise-machine"],
    ["french press", "skullcrusher-barbell"],
    ["hipthrust", "hip-thrust-barbell"],
    ["lat pull down", "lat-pulldown-cable"],
    ["cruches", "crunch"],
    ["romainan deadlift", "romanian-deadlift-barbell"],
    ["dumbell press", "bench-press-dumbbell"],
  ])("takes %s for %s, in either language", (query, id) => {
    expect(ids(query)[0]).toBe(id);
    expect(ids(query, german)[0]).toBe(id);
  });

  it("finds everything it found before", () => {
    // Every word somewhere in the names, as the list used to look for them
    const before = (word: string) =>
      CATALOGUE.filter(({ name, germanName, aliases = [] }) =>
        [name, germanName, ...aliases].join(" ").toLowerCase().includes(word),
      ).map(({ id }) => id);
    for (const word of ["bench", "drück", "rudern", "press", "maschine", "curl", "heben", "zug"]) {
      expect(ids(word)).toEqual(expect.arrayContaining(before(word)));
    }
  });

  it("puts the name as typed first, then what begins like it, then the rest", () => {
    expect(ids("incline push up")[0]).toBe("incline-push-up");
    expect(ids("Bench Press - Close Grip (Barbell)")[0]).toBe("bench-press-close-grip-barbell");
    const rows = ids("row", CATALOGUE, ["t-bar-row"], ["seated-row-machine"]);
    expect(rows.slice(0, 3)).toEqual(["t-bar-row", "seated-row-machine", "bent-over-row-barbell"]);
    // A favourite does not overtake a better match
    expect(ids("push up", CATALOGUE, ["incline-push-up"])[0]).toBe("push-up");
  });

  it("does not take short forms for parts of words", () => {
    expect(ids("bb").every((id) => !id.includes("dumbbell"))).toBe(true);
    expect(ids("dl")).not.toContain("pendlay-row-barbell");
  });

  it("forgives typos only when nothing fits as typed, and not in short words", () => {
    expect(ids("rack")).not.toContain("back-extension");
    expect(ids("xyz")).toEqual([]);
    expect(ids("zzzzzzzzz")).toEqual([]);
    // Nothing to go by yet, so nothing is left out
    expect(ids("-")).toHaveLength(CATALOGUE.length);
    expect(ids("krezhebn")[0]).toBe("deadlift-barbell");
  });

  it("finds exercises by muscle and equipment, after those that are called so", () => {
    const chest = ids("chest");
    expect(chest[0]).toContain("chest");
    expect(chest.indexOf("bench-press-barbell")).toBeGreaterThan(chest.lastIndexOf("chest-fly-cable"));
    expect(ids("beine")).toContain("squat-barbell");
    expect(ids("po")).toContain("glute-kickback-cable");
    // Not every press, for the "rücken" in "Bankdrücken"
    expect(ids("rücken")).toContain("lat-pulldown-cable");
    expect(ids("rücken")).not.toContain("bench-press-barbell");
    const covered = (words: Readonly<Record<string, string>>, id: string, label: string) =>
      wordsOf(label).every((word) => wordsOf(words[id]!).some((known) => known.startsWith(word)));
    const missing = [muscleTexts.en, muscleTexts.de].flatMap((texts) =>
      MUSCLES.filter((id) => !covered(MUSCLE_WORDS, id, texts[id])),
    );
    expect(missing).toEqual([]);
    // "Plate loaded" is as good as "plate", "body weight" is written as one
    expect(EQUIPMENT.filter((id) => !covered(EQUIPMENT_WORDS, id, equipmentTexts.de[id]))).toEqual(["plate", "other"]);
  });

  it("says when it only shows the closest ones", () => {
    const find = (query: string) => findExercises(CATALOGUE, query, [], []);
    expect(find("bench").exact).toBe(true);
    expect(find("benhc").exact).toBe(false);
    expect(find("xyz")).toEqual({ exercises: [], exact: true });
    const some = find("latzug blubb");
    expect([some.exact, some.exercises[0]!.id]).toEqual([false, "lat-pulldown-cable"]);
  });

  it("ranks a wrong first letter behind other typos", () => {
    const named = (name: string) => ({ ...CATALOGUE[0]!, id: name, name, germanName: undefined, aliases: undefined });
    expect(ids("curk", [named("Kurk x"), named("Turk"), named("Curl")] as Exercise[])).toEqual([
      "Curl",
      "Kurk x",
      "Turk",
    ]);
  });

  it("finds own exercises, also with accents and without any alias", () => {
    const own = { ...CATALOGUE[0]!, id: "own", name: "Développé Übung", germanName: undefined, aliases: undefined };
    expect(ids("developpe uebung", [own as Exercise])).toEqual(["own"]);
  });

  it("knows only short forms and basics that lead somewhere", () => {
    expect(Object.keys(SLANG).filter((short) => ids(short).length === 0)).toEqual([]);
    expect(BASICS.filter((id) => !CATALOGUE.some((exercise) => exercise.id === id))).toEqual([]);
  });
});
