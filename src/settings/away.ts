import { parseAway, type Away } from "../core/away";
import { defineSection, hidden } from "./define";

/** No rows: the days are entered in the calendar. */
export const away = defineSection("away", { en: "Time off", de: "Auszeiten" }, { away: hidden<Away[]>([], parseAway) });
