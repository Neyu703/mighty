import type { Exercise } from "../core/types";
import rows from "./exercises.json";

/** Built-in exercises; names follow Strong's export so imports match. */
export const CATALOGUE = rows as Exercise[];
