import { describe, expect, it } from "vitest";
import { addYears, copyToYear, shiftTitleYears, weekShiftDays } from "./copyYear";
import { weekday } from "./dates";
import type { Calendar } from "./types";

function calendar(): Calendar {
  return {
    id: "orig",
    title: "2026-2027",
    startDate: "2026-09-08",
    endDate: "2027-06-11",
    weekdays: [true, true, true, true, true, false, false],
    rotation: ["A", "B", "C"],
    skips: [{ date: "2026-11-26", endDate: "2026-11-27" }, { date: "2026-12-25" }, { date: "" }],
    resets: [{ date: "2027-01-04", letter: "A" }],
    labels: [{ date: "2026-09-08", label: "First day" }],
  };
}

describe("copyYear", () => {
  it("moves dates by whole weeks so they keep their day of the week", () => {
    const original = calendar();
    const copy = copyToYear(original, 1, "weekday");

    expect(copy.id).not.toBe(original.id);
    expect(copy.title).toBe("2027-2028");
    expect(copy.startDate).toBe("2027-09-07");
    expect(copy.endDate).toBe("2028-06-09");
    // Thanksgiving 2026 (Nov 26) → Thanksgiving 2027 (Nov 25)
    expect(copy.skips).toEqual([{ date: "2027-11-25", endDate: "2027-11-26" }, { date: "2027-12-24" }, { date: "" }]);
    expect(copy.resets).toEqual([{ date: "2028-01-03", letter: "A" }]);
    expect(copy.labels).toEqual([{ date: "2027-09-07", label: "First day" }]);
    expect(weekday(copy.startDate)).toBe(weekday(original.startDate));

    // Everything else is kept, and the original is untouched
    expect(copy.rotation).toEqual(["A", "B", "C"]);
    expect(copy.weekdays).toEqual(original.weekdays);
    expect(original).toEqual(calendar());
  });

  it("moves dates to the same month and day", () => {
    const copy = copyToYear(calendar(), 1, "date");
    expect(copy.startDate).toBe("2027-09-08");
    expect(copy.skips[1]).toEqual({ date: "2027-12-25" });
    expect(copy.resets[0].date).toBe("2028-01-04");
  });

  it("picks the whole-week shift closest to the new year", () => {
    expect(weekShiftDays("2026-09-08", 1)).toBe(364);
    // Five years drift five or six days with 52-week steps; 261 weeks lands closer
    expect(weekShiftDays("2026-09-08", 5)).toBe(1827);
    expect(weekShiftDays("", 2)).toBe(728);
  });

  it("handles Feb 29", () => {
    expect(addYears("2028-02-29", 1)).toBe("2029-02-28");
    expect(addYears("2028-02-29", 4)).toBe("2032-02-29");
  });

  it("moves years in titles", () => {
    expect(shiftTitleYears("2026-2027", 1)).toBe("2027-2028");
    expect(shiftTitleYears("2026–27 Upper School", 1)).toBe("2027–28 Upper School");
    expect(shiftTitleYears("School year 2099-00", 1)).toBe("School year 2100-01");
    expect(shiftTitleYears("Fall 2026", 2)).toBe("Fall 2028");
    expect(shiftTitleYears("Room 1234", 1)).toBe("Room 1234");
    expect(copyToYear({ ...calendar(), title: "Main" }, 1, "weekday").title).toBe("Main (copy)");
    expect(copyToYear(calendar(), 1, "weekday", "Custom").title).toBe("Custom");
  });
});
