import type { MuscleUsage } from "../data/muscles";

/** Ordered keyword rules for exercises missing from the catalogue; the first match wins. */
const RULES: [RegExp, MuscleUsage][] = [
  [/calf/, { primary: ["calves"], secondary: [] }],
  [/reverse fly|face pull/, { primary: ["shoulders"], secondary: ["upperBack"] }],
  [/upright row/, { primary: ["shoulders", "traps"], secondary: [] }],
  [/shrug/, { primary: ["traps"], secondary: [] }],
  [/leg raise|crunch|sit up|plank|abdominal/, { primary: ["abs"], secondary: [] }],
  [/raise/, { primary: ["shoulders"], secondary: [] }],
  [/shoulder press|overhead press|arnold press/, { primary: ["shoulders"], secondary: ["triceps"] }],
  [/triceps|skullcrusher/, { primary: ["triceps"], secondary: [] }],
  [/chest dip/, { primary: ["chest"], secondary: ["triceps"] }],
  [/pullover|pulldown|pushdown|pull up|chin up/, { primary: ["lats"], secondary: ["biceps"] }],
  [/row/, { primary: ["upperBack"], secondary: ["lats", "biceps"] }],
  [/leg curl/, { primary: ["hamstrings"], secondary: [] }],
  [/curl/, { primary: ["biceps"], secondary: ["forearms"] }],
  [/chest|bench|pec|push up|fly|decline press/, { primary: ["chest"], secondary: ["shoulders", "triceps"] }],
  [/romanian deadlift/, { primary: ["hamstrings", "glutes"], secondary: ["lowerBack"] }],
  [/deadlift/, { primary: ["lowerBack", "glutes", "hamstrings"], secondary: ["traps"] }],
  [/leg extension/, { primary: ["quads"], secondary: [] }],
  [/squat|leg press|lunge/, { primary: ["quads"], secondary: ["glutes"] }],
  [/hip thrust|glute|kick ?back/, { primary: ["glutes"], secondary: ["hamstrings"] }],
  [/abductor/, { primary: ["abductors"], secondary: [] }],
  [/adductor/, { primary: ["adductors"], secondary: [] }],
];

/** Guesses trained muscles from an exercise name; empty for unknown names. */
export function guessMuscles(name: string): MuscleUsage {
  const lower = name.toLowerCase();
  const match = RULES.find(([pattern]) => pattern.test(lower))?.[1];
  return { primary: [...(match?.primary ?? [])], secondary: [...(match?.secondary ?? [])] };
}
