/**
 * Creates a random identifier; works without a secure context, unlike crypto.randomUUID.
 * @returns 16 hex characters
 */
export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
