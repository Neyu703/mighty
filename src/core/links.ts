/** @returns the address if it is a web page, so that a stored link can never run anything else */
export function webLink(text: string | undefined): string | null {
  try {
    const url = new URL(text?.trim() ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
