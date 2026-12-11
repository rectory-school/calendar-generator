import { describe, expect, it } from "vitest";
import { defaultAppData, defaultColorSets } from "./presets";
import { getDateLetterMap } from "./rotation";
import {
  listRecovered,
  loadApp,
  parseImport,
  RECOVERY_PREFIX,
  saveApp,
  serializeApp,
  serializeCalendar,
  serializeColorSets,
  STORAGE_KEY,
} from "./storage";
import type { AppData, Calendar } from "./types";
import { ImportError, validateCalendar, hasErrors, validateCustomRange } from "./validation";

const calendar: Calendar = {
  id: "c1",
  title: "2026-2027",
  startDate: "2026-09-08",
  endDate: "2027-06-04",
  weekdays: [true, true, true, true, true, false, false],
  rotation: ["A", "B"],
  skips: [{ date: "2026-11-25", endDate: "2026-11-27" }],
  resets: [{ date: "2027-01-04", letter: "A" }],
  labels: [{ date: "2026-11-25", label: "Thanksgiving" }],
};

function memoryStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => void items.set(k, v),
    get length() {
      return items.size;
    },
    key: (i: number) => [...items.keys()][i] ?? null,
    items,
  };
}

describe("storage", () => {
  it("round-trips a full backup", () => {
    const data: AppData = { ...defaultAppData(), calendars: [calendar] };
    const parsed = parseImport(serializeApp(data));
    expect(parsed).toEqual({ kind: "app", data });
  });

  it("round-trips a single calendar", () => {
    expect(parseImport(serializeCalendar(calendar))).toEqual({ kind: "calendar", calendar });
  });

  it("saves and loads from storage", () => {
    const storage = memoryStorage();
    const data: AppData = { ...defaultAppData(), calendars: [calendar] };
    saveApp(storage, data);
    expect(storage.items.has(STORAGE_KEY)).toBe(true);
    expect(loadApp(storage)).toEqual({ data });
  });

  it("round-trips color sets", () => {
    const sets = defaultColorSets();
    expect(parseImport(serializeColorSets(sets))).toEqual({ kind: "colorSets", colorSets: sets });
  });

  it("rejects bad color set files", () => {
    const bad = { kind: "colorSets", version: 1, colorSets: [{ ...defaultColorSets()[0], line: "orange" }] };
    expect(() => parseImport(JSON.stringify(bad))).toThrow(/colorSets\[0\]\.line/);
    expect(() => parseImport(JSON.stringify({ kind: "colorSets", version: 2, colorSets: [] }))).toThrow(/version 2/);
  });

  it("falls back to defaults when storage is empty", () => {
    expect(loadApp(memoryStorage())).toEqual({ data: defaultAppData() });
  });

  it("sets unreadable data aside before falling back to defaults", () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, "{nope");
    const result = loadApp(storage, new Date("2026-12-11T10:00:00Z"));

    expect(result.data).toEqual(defaultAppData());
    expect(result.unreadable).toEqual({
      text: "{nope",
      error: "This file is not valid JSON",
      savedAs: `${RECOVERY_PREFIX}2026-12-11T10:00:00.000Z`,
    });
    expect(listRecovered(storage)).toEqual([
      { key: `${RECOVERY_PREFIX}2026-12-11T10:00:00.000Z`, text: "{nope", when: "2026-12-11T10:00:00.000Z" },
    ]);
  });

  it("reports when unreadable data can't be set aside", () => {
    const storage = memoryStorage();
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 2 }));
    storage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
    expect(loadApp(storage).unreadable?.savedAs).toBeNull();
  });

  it("keeps calendars with dates the user has cleared", () => {
    const storage = memoryStorage();
    const blank: Calendar = {
      ...calendar,
      startDate: "",
      skips: [{ date: "" }, { date: "2026-12-21", endDate: "" }],
      resets: [{ date: "", letter: "A" }],
      labels: [{ date: "", label: "Later" }],
    };
    saveApp(storage, { ...defaultAppData(), calendars: [blank] });

    const result = loadApp(storage);
    expect(result.unreadable).toBeUndefined();
    expect(result.data.calendars[0]).toEqual({ ...blank, skips: [{ date: "" }, { date: "2026-12-21" }] });
  });

  it("repairs a layout size saved blank by an earlier build", () => {
    const storage = memoryStorage();
    const data = { ...defaultAppData(), calendars: [calendar] };
    (data.layouts[0] as unknown as Record<string, unknown>).lineWidth = null;
    saveApp(storage, data);

    const result = loadApp(storage);
    expect(result.unreadable).toBeUndefined();
    expect(result.data.calendars).toEqual([calendar]);
    expect(result.data.layouts[0].lineWidth).toBe(1);
  });

  it("rejects bad files with readable errors", () => {
    expect(() => parseImport("not json")).toThrow(ImportError);
    expect(() => parseImport(JSON.stringify({ version: 2 }))).toThrow(/unsupported version 2/);

    const bad = { ...defaultAppData(), calendars: [{ ...calendar, startDate: "9/8/2026" }] };
    expect(() => parseImport(JSON.stringify(bad))).toThrow(/calendars\[0\]\.startDate/);

    const badColor = defaultAppData();
    badColor.colorSets[0].title = "red";
    expect(() => parseImport(JSON.stringify(badColor))).toThrow(/colorSets\[0\]\.title/);
  });
});

describe("validation", () => {
  it("accepts a valid calendar", () => {
    expect(hasErrors(validateCalendar(calendar))).toBe(false);
  });

  it("flags model rule violations", () => {
    const e = validateCalendar({
      ...calendar,
      startDate: "2027-07-01",
      rotation: ["A", "A", "BC"],
    });
    expect(e.dates).toContain("End date must be after start date");
    expect(e.rotation).toHaveLength(2);
  });

  it("flags resets and labels that are not on the calendar", () => {
    const e = validateCalendar({
      ...calendar,
      resets: [{ date: "2026-09-12", letter: "A" }, { date: "2026-09-14", letter: "Z" }],
      labels: [{ date: "2026-09-13", label: "Sunday" }],
    });
    expect(e.resets[0]).toContain("Date is not a day on this calendar"); // Saturday
    expect(e.resets[1]).toContain("Choose a day from the rotation");
    expect(e.labels[0]).toContain("Date is not a day on this calendar");
  });

  it("flags blank dates without failing", () => {
    const blank: Calendar = {
      ...calendar,
      skips: [{ date: "" }],
      resets: [{ date: "", letter: "A" }],
      labels: [{ date: "", label: "X" }],
    };
    const e = validateCalendar(blank);
    expect(e.skips[0]).toContain("Date is required");
    expect(e.resets[0]).toContain("Date is required");
    expect(e.labels[0]).toContain("Date is required");
    expect(validateCalendar({ ...calendar, endDate: "" }).dates).toContain("Start and end dates are required");

    // Blank rows are left out of the rotation rather than breaking it
    expect(getDateLetterMap(blank)).toEqual(getDateLetterMap({ ...calendar, skips: [], resets: [], labels: [] }));
    expect(getDateLetterMap({ ...calendar, startDate: "" }).size).toBe(0);
  });

  it("refuses calendars and ranges over 10 years long", () => {
    const long = { ...calendar, startDate: "0202-09-01" };
    expect(validateCalendar(long).dates).toContain("A calendar can be at most 10 years long");
    expect(getDateLetterMap(long).size).toBe(0);
    // Rows aren't flagged as off the calendar while the calendar's dates are wrong
    expect(validateCalendar(long).resets[0]).toEqual([]);
    expect(validateCustomRange(calendar, "X", "0202-09-01", "2026-10-01")).toContain(
      "A range can be at most 10 years long",
    );
  });

  it("flags bad skip ranges", () => {
    const e = validateCalendar({ ...calendar, skips: [{ date: "2026-11-27", endDate: "2026-11-25" }] });
    expect(e.skips[0]).toContain("End date must be after start date");
  });

  it("validates custom ranges like CustomCalendarForm", () => {
    expect(validateCustomRange(calendar, "X", "2026-10-01", "2026-10-31")).toEqual([]);
    expect(validateCustomRange(calendar, "X", "2026-10-01", "2026-10-01")).toContain(
      "End date must be after start date",
    );
    expect(validateCustomRange(calendar, "X", "2027-07-01", "2027-07-31")).toContain(
      "Start date must be before the calendar's end date",
    );
  });
});
