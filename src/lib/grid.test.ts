/** Ported from calendar_generator/test_grids.py, plus new cases */

import { describe, expect, it } from "vitest";
import { getGrid } from "./grid";
import type { GridItem } from "./types";

const MON_FRI_HEADERS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const item = (date: string, letter: string | null = null, label: string | null = null): GridItem => ({
  date,
  letter,
  label,
});

describe("getGrid", () => {
  it("includes January 31st, 2022 (Jan 1st falls on a Saturday)", () => {
    const days = new Map<string, string>(
      Object.entries({
        "2022-01-05": "E",
        "2022-01-06": "C",
        "2022-01-07": "A",
        "2022-01-10": "F",
        "2022-01-11": "D",
        "2022-01-12": "B",
        "2022-01-13": "G",
        "2022-01-14": "E",
        "2022-01-18": "C",
        "2022-01-19": "A",
        "2022-01-20": "F",
        "2022-01-21": "D",
        "2022-01-24": "B",
        "2022-01-25": "G",
        "2022-01-26": "E",
        "2022-01-27": "C",
        "2022-01-28": "A",
        "2022-01-31": "F",
      }),
    );

    const actual = getGrid({
      letterMap: days,
      labelMap: new Map(),
      start: "2022-01-01",
      end: "2022-01-31",
    });

    expect(actual).toEqual({
      title: "January 2022",
      headers: MON_FRI_HEADERS,
      grid: [
        [item("2022-01-03"), item("2022-01-04"), item("2022-01-05", "E"), item("2022-01-06", "C"), item("2022-01-07", "A")],
        [item("2022-01-10", "F"), item("2022-01-11", "D"), item("2022-01-12", "B"), item("2022-01-13", "G"), item("2022-01-14", "E")],
        [item("2022-01-17"), item("2022-01-18", "C"), item("2022-01-19", "A"), item("2022-01-20", "F"), item("2022-01-21", "D")],
        [item("2022-01-24", "B"), item("2022-01-25", "G"), item("2022-01-26", "E"), item("2022-01-27", "C"), item("2022-01-28", "A")],
        [item("2022-01-31", "F"), null, null, null, null],
      ],
    });
  });

  it("generates the March 2021 grid", () => {
    const days = new Map<string, string>(
      Object.entries({
        "2021-03-01": "O",
        "2021-03-02": "B",
        "2021-03-03": "O",
        "2021-03-04": "B",
        "2021-03-15": "O",
        "2021-03-16": "B",
        "2021-03-17": "O",
        "2021-03-18": "B",
        "2021-03-19": "O",
        "2021-03-22": "B",
        "2021-03-23": "O",
        "2021-03-24": "B",
        "2021-03-25": "O",
        "2021-03-26": "B",
        "2021-03-29": "O",
        "2021-03-30": "B",
        "2021-03-31": "O",
      }),
    );

    const actual = getGrid({
      letterMap: days,
      labelMap: new Map(),
      start: "2021-03-01",
      end: "2021-03-31",
    });

    expect(actual).toEqual({
      title: "March 2021",
      headers: MON_FRI_HEADERS,
      grid: [
        [item("2021-03-01", "O"), item("2021-03-02", "B"), item("2021-03-03", "O"), item("2021-03-04", "B"), item("2021-03-05")],
        [item("2021-03-08"), item("2021-03-09"), item("2021-03-10"), item("2021-03-11"), item("2021-03-12")],
        [item("2021-03-15", "O"), item("2021-03-16", "B"), item("2021-03-17", "O"), item("2021-03-18", "B"), item("2021-03-19", "O")],
        [item("2021-03-22", "B"), item("2021-03-23", "O"), item("2021-03-24", "B"), item("2021-03-25", "O"), item("2021-03-26", "B")],
        [item("2021-03-29", "O"), item("2021-03-30", "B"), item("2021-03-31", "O"), null, null],
      ],
    });
  });

  it("does not add a phantom empty last row (October 2021)", () => {
    const letters = ["A", "B"];
    const dates = [
      "2021-10-01", "2021-10-04", "2021-10-05", "2021-10-06", "2021-10-07", "2021-10-08",
      "2021-10-11", "2021-10-12", "2021-10-13", "2021-10-14", "2021-10-15",
      "2021-10-18", "2021-10-19", "2021-10-20", "2021-10-21", "2021-10-22",
      "2021-10-25", "2021-10-26", "2021-10-27", "2021-10-28", "2021-10-29",
    ];
    const days = new Map(dates.map((d, i) => [d, letters[i % 2]]));

    const actual = getGrid({
      letterMap: days,
      labelMap: new Map(),
      start: "2021-10-01",
      end: "2021-10-29",
      weekStart: 6,
    });

    expect(actual).toEqual({
      title: "October 2021",
      headers: MON_FRI_HEADERS,
      grid: [
        [null, null, null, null, item("2021-10-01", "A")],
        [item("2021-10-04", "B"), item("2021-10-05", "A"), item("2021-10-06", "B"), item("2021-10-07", "A"), item("2021-10-08", "B")],
        [item("2021-10-11", "A"), item("2021-10-12", "B"), item("2021-10-13", "A"), item("2021-10-14", "B"), item("2021-10-15", "A")],
        [item("2021-10-18", "B"), item("2021-10-19", "A"), item("2021-10-20", "B"), item("2021-10-21", "A"), item("2021-10-22", "B")],
        [item("2021-10-25", "A"), item("2021-10-26", "B"), item("2021-10-27", "A"), item("2021-10-28", "B"), item("2021-10-29", "A")],
      ],
    });
  });

  it("places non-contiguous weekdays in the right columns", () => {
    // Mon / Wed / Fri only
    const days = new Map([
      ["2021-03-01", "A"],
      ["2021-03-03", "B"],
      ["2021-03-05", "C"],
      ["2021-03-08", "A"],
    ]);

    const actual = getGrid({
      letterMap: days,
      labelMap: new Map(),
      start: "2021-03-01",
      end: "2021-03-08",
    });

    expect(actual.headers).toEqual(["Monday", "Wednesday", "Friday"]);
    expect(actual.grid).toEqual([
      [item("2021-03-01", "A"), item("2021-03-03", "B"), item("2021-03-05", "C")],
      [item("2021-03-08", "A"), null, null],
    ]);
  });

  it("includes labels and uses a range title across months", () => {
    const actual = getGrid({
      letterMap: new Map([
        ["2021-03-31", "A"],
        ["2021-04-01", "B"],
      ]),
      labelMap: new Map([["2021-04-01", "No school"]]),
      start: "2021-03-31",
      end: "2021-04-01",
    });

    expect(actual.title).toBe("Mar 31, 2021 to Apr 01, 2021");
    expect(actual.grid).toEqual([[item("2021-03-31", "A"), item("2021-04-01", "B", "No school")]]);
  });

  it("uses a custom title", () => {
    const actual = getGrid({
      letterMap: new Map([["2021-03-31", "A"]]),
      labelMap: new Map(),
      start: "2021-03-31",
      end: "2021-03-31",
      customTitle: "Exam week",
    });
    expect(actual.title).toBe("Exam week");
    expect(actual.grid).toEqual([[item("2021-03-31", "A")]]);
  });
});
