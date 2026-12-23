import { describe, expect, it } from "vitest";
import { stringWidth } from "./fonts";
import { wrap } from "./settings";

describe("wrap", () => {
  const fits = (lines: string[]) => lines.every((l) => stringWidth(l, "Helvetica", 10) <= 100);

  it("breaks between words", () => {
    const text = "one two three four five six seven eight nine ten eleven twelve";
    const lines = wrap(text, "Helvetica", 10, 100);
    expect(lines.length).toBeGreaterThan(1);
    expect(fits(lines)).toBe(true);
    expect(lines.join(" ")).toBe(text);
  });

  it("splits a word too long for a line", () => {
    const lines = wrap("x".repeat(60), "Helvetica", 10, 100);
    expect(fits(lines)).toBe(true);
    expect(lines.join("")).toBe("x".repeat(60));
  });
});
