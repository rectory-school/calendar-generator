import { describe, expect, it } from "vitest";
import { addDays, daysInMonth, diffDays, displayDate, weekday } from "./dates";

describe("dates", () => {
  it("handles years below 100 (Date.UTC would read them as 1900-1999)", () => {
    expect(addDays("0002-12-31", 1)).toBe("0003-01-01");
    expect(weekday("0001-01-01")).toBe(0); // a Monday in the proleptic Gregorian calendar
    expect(diffDays("0099-01-01", "0100-01-01")).toBe(365);
    expect(daysInMonth(4, 2)).toBe(29);
    expect(daysInMonth(100, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
  });

  it("shows a blank date as 'no date'", () => {
    expect(displayDate("")).toBe("no date");
    expect(displayDate("2026-09-07")).toBe("Mon, Sep 7, 2026");
  });
});
