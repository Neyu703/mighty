import { parseCsv, type CsvRow } from "../csv";
import { groupRows } from "./exchange";
import { localDay, measured, parseNumber, parseStamp } from "./shared";
import type { FlatSet, Reader } from "./types";

const LOGS = "EXERCISE LOGS";
const SESSIONS = "WORKOUT SESSIONS";
/** Real exports pad a title with more hashes than "### NAME ###". */
const TITLE = /^\s*#{3,}\s*([^#]*?)\s*#{3,}\s*$/;
const HAS_LOGS = /^\s*#{3,}\s*EXERCISE LOGS\s*#{3,}\s*$/im;

/** The tables of the file by title; a line of hashes alone ends one. */
function sectionsOf(text: string): Map<string, CsvRow[]> {
  const sections = new Map<string, string[]>();
  let current: string[] | undefined;
  for (const line of text.split(/\r?\n/)) {
    const title = TITLE.exec(line)?.[1];
    if (title) {
      current = [];
      sections.set(title.toUpperCase(), current);
    } else if (/^\s*#+\s*$/.test(line)) {
      current = undefined;
    } else {
      current?.push(line);
    }
  }
  return new Map([...sections].map(([title, lines]) => [title, parseCsv(lines.join("\n").trim())]));
}

/** JEFIT: one file of several tables. It names no weight unit and no workouts. */
export const jefit: Reader = {
  id: "jefit",
  name: "JEFIT",
  experimental: true,
  detect: ({ text }) => HAS_LOGS.test(text),
  read({ text }) {
    const sections = sectionsOf(text);
    const sessions = new Map((sections.get(SESSIONS) ?? []).map((row) => [row["_id"], row]));
    const sets = sections.get(LOGS)!.flatMap((row): FlatSet[] => {
      const day = row["mydate"] ?? "";
      const exercise = (row["ename"] ?? "").trim();
      const session = sessions.get(row["belongsession"] ?? "");
      const start = parseNumber(session?.["starttime"] ?? "") * 1000;
      // The start only counts when it falls on the logged day in this time zone too
      const timed = start > 0 && localDay(start) === day;
      const base = {
        workout: "JEFIT",
        startedAt: timed ? start : parseStamp(`${day} 12:00:00`),
        duration: timed ? parseNumber(session?.["total_time"] ?? "") : 0,
        workoutNotes: "",
        exercise,
        exerciseNotes: "",
        superset: "",
      };
      return (row["logs"] ?? "").split(",").flatMap((log): FlatSet[] => {
        const [, weight, reps] = /^\s*(\d+(?:\.\d+)?)?\s*x\s*(\d+)\s*$/i.exec(log) ?? [];
        if (exercise === "" || !(Number(reps) > 0)) {
          return [];
        }
        return [
          {
            ...base,
            type: "normal",
            weight: measured(Number(weight ?? 0)),
            reps: Number(reps),
            distance: null,
            seconds: null,
            rpe: null,
            side: null,
            notes: "",
          },
        ];
      });
    });
    return groupRows(sets, null);
  },
};
