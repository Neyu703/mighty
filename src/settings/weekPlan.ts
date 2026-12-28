import { NO_PLAN, parseWeekPlan, type WeekPlan } from "../core/weekPlan";
import { defineSection, hidden } from "./define";

/** No rows: the week is planned on the start page. */
export const weekPlan = defineSection(
  "weekPlan",
  { en: "Week plan", de: "Wochenplan" },
  { weekPlan: hidden<WeekPlan>(NO_PLAN, parseWeekPlan) },
);
