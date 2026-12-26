/** The values a number may take; both ends count. */
export type Range = readonly [min: number, max: number];

export const inRange = (value: number, [min, max]: Range): boolean => value >= min && value <= max;

/**
 * Parses user input with decimal comma or point.
 * @returns a non-negative number, or null for empty or invalid input
 */
export function parseDecimal(text: string): number | null {
  const value = Number(text.trim().replace(",", "."));
  return text.trim() !== "" && Number.isFinite(value) && value >= 0 ? value : null;
}

/**
 * Parses a time input: "90" (seconds), "1:30", "1:02:03", or "130" as 1:30, because the phone's
 * number pad has no colon.
 * @returns seconds, or null for empty or invalid input
 */
export function parseClock(text: string): number | null {
  const parts = text.trim().split(":");
  if (text.trim() === "" || parts.length > 3 || parts.some((part) => !/^\d+$/.test(part))) {
    return null;
  }
  const [only = ""] = parts;
  if (parts.length === 1 && only.length > 2) {
    return Number(only.slice(0, -2)) * 60 + Number(only.slice(-2));
  }
  return parts.reduce((total, part) => total * 60 + Number(part), 0);
}

/** Formats seconds as "m:ss" or "h:mm:ss". */
export function formatClock(totalSeconds: number): string {
  const whole = Math.max(0, Math.round(totalSeconds));
  const seconds = String(whole % 60).padStart(2, "0");
  const minutes = Math.floor(whole / 60) % 60;
  const hours = Math.floor(whole / 3600);
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

/** Characters a number field takes, the decimal sign included: enough for 102.25 and 42.195. */
const MAX_LENGTH = 6;

/** What may stand in a number field: digits, and for decimals one comma or point. Anything after a second sign goes. */
export const cleanNumber = (text: string, decimals: boolean): string =>
  (decimals ? text.replace(/[^\d.,]/g, "").replace(/([.,].*?)[.,].*$/, "$1") : text.replace(/\D.*$/, "")).slice(
    0,
    MAX_LENGTH,
  );

export const CM_PER_INCH = 2.54;
const INCHES_PER_FOOT = 12;

/** A height in centimetres as whole feet and the inches beyond them. */
export function toFeet(cm: number): [feet: number, inches: number] {
  const inches = Math.round(cm / CM_PER_INCH);
  return [Math.floor(inches / INCHES_PER_FOOT), inches % INCHES_PER_FOOT];
}

/** Whole centimetres, as a height is stored; every whole inch comes back unchanged. */
export const fromFeet = (feet: number, inches: number): number =>
  Math.round((feet * INCHES_PER_FOOT + inches) * CM_PER_INCH);

/** A range of centimetres in the whole inches that lie inside it. */
export const inchesWithin = ([min, max]: Range): Range => [Math.ceil(min / CM_PER_INCH), Math.floor(max / CM_PER_INCH)];
