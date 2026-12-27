import { describe, expect, it } from "vitest";
import { stringWidth } from "./fonts";
import { defaultLayouts } from "../presets";
import type { Calendar } from "../types";
import { Layout } from "./layout";
import { arrangeSettings, wrap } from "./settings";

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

describe("arrangeSettings", () => {
  const calendar = (labelCount: number): Calendar => ({
    title: "2022-2023",
    startDate: "2022-09-07",
    endDate: "2023-06-01",
    weekdays: [true, true, true, true, true, false, false],
    rotation: ["A", "B"],
    skips: [],
    resets: [],
    labels: Array.from({ length: labelCount }, (_, i) => ({
      date: `2022-10-${String((i % 28) + 1).padStart(2, "0")}`,
      label: "Half Day",
    })),
  });
  const layout = (width: number, height: number) =>
    Layout.fromPreset({ ...defaultLayouts()[0], width, height });
  const columns = (lines: { x: number }[]) => new Set(lines.map((l) => l.x)).size;
  const pages = (lines: { page: number }[]) => new Set(lines.map((l) => l.page)).size;

  it("uses one column when that fits on a page", () => {
    const lines = arrangeSettings(layout(612, 792), calendar(10));
    expect(columns(lines)).toBe(1);
    expect(pages(lines)).toBe(1);
  });

  it("uses two columns rather than spill onto a second page", () => {
    const lines = arrangeSettings(layout(792, 612), calendar(20));
    expect(columns(lines)).toBe(2);
    expect(pages(lines)).toBe(1);
  });

  it("starts a section in the next column rather than split it", () => {
    const lines = arrangeSettings(layout(792, 612), calendar(20));
    const from = lines.findIndex((l) => l.text === "Labels");
    expect(new Set(lines.slice(from).map((l) => l.x)).size).toBe(1);
    expect(lines[from].x).toBeGreaterThan(lines[0].x);
  });

  it("keeps every line inside the margins of a long calendar", () => {
    const lines = arrangeSettings(layout(792, 612), calendar(200));
    expect(pages(lines)).toBeGreaterThan(1);
    expect(lines.every((l) => l.y >= 54 && l.x < 792 - 54)).toBe(true);
  });
});
