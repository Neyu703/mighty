import type { CsvRow } from "../csv";

/** Looks up cells by header name, ignoring a "(unit)" suffix. */
export function columnsOf(rows: CsvRow[]) {
  const headers = new Map(Object.keys(rows[0] ?? {}).map((header) => [baseName(header), header]));
  return {
    header: (name: string): string => headers.get(name) ?? "",
    cell: (row: CsvRow, name: string): string => row[headers.get(name) ?? ""] ?? "",
  };
}

export const baseName = (header: string): string => header.replace(/\s*\(.*\)\s*$/, "").trim();

export function parseNumber(text: string): number {
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) ? value : 0;
}

/** For values where nothing and zero mean the same: a set without weight, a run without reps. */
export const measured = (value: number): number | null => (value > 0 ? value : null);

export const optionalNumber = (text: string): number | null => (text === "" ? null : parseNumber(text));

/** "2022-02-28 11:49:43" is local time; the T makes every browser parse it. */
export const parseStamp = (text: string): number => new Date(text.replace(" ", "T")).getTime();

export const pad = (value: number): string => String(value).padStart(2, "0");

export const localDay = (time: number): string => {
  const date = new Date(time);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

export const localStamp = (time: number): string => {
  const date = new Date(time);
  return `${localDay(time)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

export function writeCsv(lines: (string | number | null)[][], delimiter: "," | ";", quoteAll = false): string {
  const cell = (value: string | number | null): string => {
    const text = value === null ? "" : String(value);
    const quoted = quoteAll || text.includes(delimiter) || /["\n\r]/.test(text);
    return quoted ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return lines.map((line) => line.map(cell).join(delimiter)).join("\n") + "\n";
}
