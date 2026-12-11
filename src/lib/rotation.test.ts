/** Ported from calendar_generator/test_models.py, plus new cases */

import { describe, expect, it } from "vitest";
import { getDateLetterMap, getSkipDates, skipRangeDays } from "./rotation";
import type { Calendar } from "./types";

const MON_FRI = [true, true, true, true, true, false, false];

function cal(overrides: Partial<Calendar>): Calendar {
  return {
    id: "test",
    title: "Test",
    startDate: "2021-01-01",
    endDate: "2021-12-31",
    weekdays: MON_FRI,
    rotation: [],
    skips: [],
    resets: [],
    labels: [],
    ...overrides,
  };
}

describe("skips", () => {
  it("expands a skip date range inclusively", () => {
    expect(skipRangeDays({ date: "2021-01-05", endDate: "2021-01-10" })).toEqual([
      "2021-01-05",
      "2021-01-06",
      "2021-01-07",
      "2021-01-08",
      "2021-01-09",
      "2021-01-10",
    ]);
  });

  it("handles a single skip date", () => {
    expect(skipRangeDays({ date: "2021-01-05" })).toEqual(["2021-01-05"]);
  });

  it("combines multiple skip entries", () => {
    const c = cal({
      skips: [{ date: "2021-01-05" }, { date: "2021-02-01", endDate: "2021-02-05" }],
    });
    expect(getSkipDates(c)).toEqual(
      new Set([
        "2021-01-05",
        "2021-02-01",
        "2021-02-02",
        "2021-02-03",
        "2021-02-04",
        "2021-02-05",
      ]),
    );
  });

  it("handles a skip range across a month boundary", () => {
    const c = cal({
      startDate: "2021-01-25",
      endDate: "2021-02-05",
      rotation: ["A", "B"],
      skips: [{ date: "2021-01-28", endDate: "2021-02-02" }],
    });
    expect(Object.fromEntries(getDateLetterMap(c))).toEqual({
      "2021-01-25": "A",
      "2021-01-26": "B",
      "2021-01-27": "A",
      "2021-01-28": null,
      "2021-01-29": null,
      "2021-02-01": null,
      "2021-02-02": null,
      "2021-02-03": "B",
      "2021-02-04": "A",
      "2021-02-05": "B",
    });
  });
});

describe("getDateLetterMap", () => {
  it("generates days with skips and resets", () => {
    const c = cal({
      startDate: "2021-01-04",
      endDate: "2021-01-15",
      rotation: ["A", "B"],
      skips: [{ date: "2021-01-06" }],
      resets: [{ date: "2021-01-12", letter: "A" }],
    });

    expect(Object.fromEntries(getDateLetterMap(c))).toEqual({
      "2021-01-04": "A",
      "2021-01-05": "B",
      "2021-01-06": null,
      "2021-01-07": "A",
      "2021-01-08": "B",
      "2021-01-11": "A",
      // We had a reset here
      "2021-01-12": "A",
      "2021-01-13": "B",
      "2021-01-14": "A",
      "2021-01-15": "B",
    });
  });

  it("maps every day to null with no rotation", () => {
    const c = cal({ startDate: "2021-01-04", endDate: "2021-01-15" });

    expect(Object.fromEntries(getDateLetterMap(c))).toEqual({
      "2021-01-04": null,
      "2021-01-05": null,
      "2021-01-06": null,
      "2021-01-07": null,
      "2021-01-08": null,
      "2021-01-11": null,
      "2021-01-12": null,
      "2021-01-13": null,
      "2021-01-14": null,
      "2021-01-15": null,
    });
  });

  it("resets mid-rotation to a later letter", () => {
    const c = cal({
      startDate: "2021-01-04",
      endDate: "2021-01-08",
      rotation: ["A", "B", "C", "D"],
      resets: [{ date: "2021-01-05", letter: "D" }],
    });

    expect([...getDateLetterMap(c).values()]).toEqual(["A", "D", "A", "B", "C"]);
  });

  it("a reset on a skipped day takes effect on the next school day", () => {
    const c = cal({
      startDate: "2021-01-04",
      endDate: "2021-01-07",
      rotation: ["A", "B", "C"],
      skips: [{ date: "2021-01-05" }],
      resets: [{ date: "2021-01-05", letter: "C" }],
    });

    expect([...getDateLetterMap(c).values()]).toEqual(["A", null, "C", "A"]);
  });

  it("excludes disabled weekdays", () => {
    const c = cal({
      startDate: "2021-01-01",
      endDate: "2021-01-07",
      weekdays: [true, false, true, false, true, false, false],
      rotation: ["X"],
    });

    expect([...getDateLetterMap(c).keys()]).toEqual([
      "2021-01-01", // Fri
      "2021-01-04", // Mon
      "2021-01-06", // Wed
    ]);
  });
});
