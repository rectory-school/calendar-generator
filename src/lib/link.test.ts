import { describe, expect, it } from "vitest";
import { decodeCalendar, encodeCalendar, newCalendar, nextCalendar } from "./link";
import type { Calendar } from "./types";

const calendar: Calendar = {
  title: "Upper School & Lower #1 = 100% — 2026.2027",
  startDate: "2026-09-08",
  endDate: "2027-06-04",
  weekdays: [true, false, true, false, true, false, true],
  rotation: ["A", "&", ".", "+"],
  skips: [{ date: "2026-11-25", endDate: "2026-11-27" }, { date: "2026-12-21" }],
  resets: [{ date: "2027-01-04", letter: "." }],
  labels: [{ date: "2026-11-25", label: "Thanksgiving. No school + more" }],
};

describe("the next calendar", () => {
  it("is the following school year, with the same rotation", () => {
    expect(nextCalendar(calendar)).toEqual({ ...newCalendar(2027), rotation: calendar.rotation });
  });

  it("counts a spring start as the school year already under way", () => {
    expect(nextCalendar({ ...calendar, startDate: "2027-01-04" }).startDate).toBe("2027-09-01");
  });

  it("falls back to the defaults", () => {
    expect(nextCalendar(null)).toEqual(newCalendar());
    expect(nextCalendar({ ...calendar, startDate: "" }).startDate).toBe(newCalendar().startDate);
  });
});

describe("calendar links", () => {
  it("round-trips a calendar", () => {
    expect(decodeCalendar(encodeCalendar(calendar))).toEqual(calendar);
    expect(decodeCalendar(encodeCalendar(newCalendar(2026)))).toEqual(newCalendar(2026));
  });

  it("round-trips blank entries made while editing", () => {
    const blank: Calendar = {
      ...calendar,
      title: "",
      startDate: "",
      rotation: ["A", ""],
      skips: [{ date: "" }],
      resets: [{ date: "", letter: "" }],
      labels: [{ date: "", label: "" }],
    };
    expect(decodeCalendar(encodeCalendar(blank))).toEqual(blank);
  });

  // A change here breaks people's bookmarks
  it("still reads a version 1 link", () => {
    const link =
      "v=1&title=2026-2027&start=2026-09-08&end=2027-06-04&days=12345&day=A&day=B" +
      "&skip=2026-11-25.2026-11-27&reset=2027-01-04.A&label=2026-11-25.Thanks+giving&z=1";
    expect(decodeCalendar(link)).toEqual({
      title: "2026-2027",
      startDate: "2026-09-08",
      endDate: "2027-06-04",
      weekdays: [true, true, true, true, true, false, false],
      rotation: ["A", "B"],
      skips: [{ date: "2026-11-25", endDate: "2026-11-27" }],
      resets: [{ date: "2027-01-04", letter: "A" }],
      labels: [{ date: "2026-11-25", label: "Thanks giving" }],
    });
  });

  it("refuses links that are cut short, from another version, or have bad dates", () => {
    const link = encodeCalendar(calendar);
    expect(() => decodeCalendar(link.slice(0, -20))).toThrow(/incomplete/);
    expect(() => decodeCalendar(link.replace("v=1", "v=2"))).toThrow(/version/);
    expect(() => decodeCalendar(link.replace("start=2026-09-08", "start=9%2F8"))).toThrow(/not a date/);
  });
});
