import { describe, expect, it } from "vitest";
import { getDateLetterMap } from "./rotation";
import type { Calendar } from "./types";
import { hasErrors, validateCalendar, validateCustomRange } from "./validation";

const calendar: Calendar = {
  title: "2026-2027",
  startDate: "2026-09-08",
  endDate: "2027-06-04",
  weekdays: [true, true, true, true, true, false, false],
  rotation: ["A", "B"],
  skips: [{ date: "2026-11-25", endDate: "2026-11-27" }],
  resets: [{ date: "2027-01-04", letter: "A" }],
  labels: [{ date: "2026-11-25", label: "Thanksgiving" }],
};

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
