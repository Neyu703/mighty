/**
 * A web app has no access to Apple Health. A shortcut on the phone has, and can be started by a link
 * that hands it text. docs/apple-health.md says what the shortcut does with it.
 */
export const HEALTH_SHORTCUT = "Mighty to Health";

/** Times are epoch milliseconds. */
export function healthLink(startedAt: number, endedAt: number): string {
  const text = JSON.stringify({
    start: new Date(startedAt).toISOString(),
    minutes: Math.max(1, Math.round((endedAt - startedAt) / 60_000)),
  });
  return `shortcuts://run-shortcut?name=${encodeURIComponent(HEALTH_SHORTCUT)}&input=text&text=${encodeURIComponent(text)}`;
}
