import { describe, expect, it } from "vitest";
import { webLink } from "../../src/core/links";

describe("web links", () => {
  it("accepts web pages only", () => {
    expect(webLink(" https://example.org/watch?v=1 ")).toBe("https://example.org/watch?v=1");
    expect(webLink("http://example.org")).toBe("http://example.org/");
    expect(webLink("javascript:alert(1)")).toBeNull();
    expect(webLink("example.org")).toBeNull();
    expect(webLink(undefined)).toBeNull();
  });
});
