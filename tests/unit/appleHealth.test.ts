import { describe, expect, it } from "vitest";
import { healthLink } from "../../src/core/appleHealth";

const textOf = (link: string): unknown => JSON.parse(new URL(link).searchParams.get("text")!);

describe("healthLink", () => {
  const start = Date.UTC(2026, 0, 5, 18, 0);

  it("hands the shortcut the start and the length in minutes", () => {
    const link = healthLink(start, start + 45.4 * 60_000);
    expect(link).toMatch(/^shortcuts:\/\/run-shortcut\?name=Mighty%20to%20Health&input=text&text=/);
    expect(textOf(link)).toEqual({ start: "2026-01-05T18:00:00.000Z", minutes: 45 });
  });

  it("never sends a workout without length", () => {
    expect(textOf(healthLink(start, start))).toMatchObject({ minutes: 1 });
  });
});
