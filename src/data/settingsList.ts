import type { Settings } from "../core/settings";
import type { Equipment } from "./muscles";
import type { SetType } from "./measurements";

export const SETTING_GROUPS = ["training", "suggestions", "look", "app"] as const;
export type SettingGroup = (typeof SETTING_GROUPS)[number];

type KeysOf<Type> = { [Key in keyof Settings]: Settings[Key] extends Type ? Key : never }[keyof Settings];

/** One row of the settings page. A new option is one entry here plus its texts. */
export type SettingEntry = { group: SettingGroup; advanced?: boolean } & (
  | { kind: "toggle"; key: KeysOf<boolean> }
  | {
      kind: "choice";
      key:
        | "unit"
        | "nextAtEnd"
        | "textSize"
        | "density"
        | "corners"
        | "buttons"
        | "typeface"
        | "motion"
        | "language"
        | "startTab";
      options: string[];
    }
  | { kind: "duration"; key: "restSeconds" }
  | { kind: "integer"; key: "repMin" | "repMax" }
  | { kind: "typeRest"; key: "restByType"; type: SetType }
  | { kind: "step"; key: "steps"; equipment: Equipment }
);

const STEP_EQUIPMENT: Equipment[] = ["barbell", "dumbbell", "machine", "cable", "smith", "kettlebell", "plate"];

export const SETTINGS_LIST: SettingEntry[] = [
  { group: "training", kind: "choice", key: "unit", options: ["kg", "lb"] },
  { group: "training", kind: "duration", key: "restSeconds" },
  { group: "training", kind: "toggle", key: "autoRest" },
  { group: "training", kind: "toggle", key: "sound" },
  { group: "training", kind: "toggle", key: "keepAwake" },
  { group: "training", kind: "toggle", key: "showPrevious", advanced: true },
  { group: "training", kind: "choice", key: "nextAtEnd", options: ["tick", "close"], advanced: true },
  { group: "training", kind: "typeRest", key: "restByType", type: "warmup", advanced: true },
  { group: "training", kind: "typeRest", key: "restByType", type: "drop", advanced: true },
  { group: "training", kind: "typeRest", key: "restByType", type: "failure", advanced: true },
  { group: "suggestions", kind: "toggle", key: "suggestions" },
  { group: "suggestions", kind: "integer", key: "repMin", advanced: true },
  { group: "suggestions", kind: "integer", key: "repMax", advanced: true },
  ...STEP_EQUIPMENT.map((equipment): SettingEntry => ({
    group: "suggestions",
    kind: "step",
    key: "steps",
    equipment,
    advanced: true,
  })),
  { group: "look", kind: "choice", key: "textSize", options: ["small", "normal", "large", "huge"] },
  { group: "look", kind: "choice", key: "density", options: ["compact", "normal", "roomy"] },
  { group: "look", kind: "choice", key: "corners", options: ["square", "soft", "round"] },
  { group: "look", kind: "choice", key: "buttons", options: ["match", "pill", "square"], advanced: true },
  { group: "look", kind: "choice", key: "typeface", options: ["system", "rounded", "serif", "mono"] },
  { group: "look", kind: "choice", key: "motion", options: ["full", "calm", "off"] },
  { group: "app", kind: "choice", key: "language", options: ["en", "de"] },
  { group: "app", kind: "choice", key: "startTab", options: ["workout", "history", "exercises"] },
];
