/** Copying a calendar to a later school year, e.g. 2026-2027 → 2027-2028 */

import { addDays, daysInMonth, diffDays, isIsoDate, makeDate, parts } from "./dates";
import { newId, type Calendar, type IsoDate } from "./types";

/**
 * How dates move to the new year:
 * - "weekday": by whole weeks, so every date keeps its day of the week (a Monday holiday stays on a
 *   Monday, Thanksgiving stays on a Thursday). Dates move by 364 or 371 days per year, whichever
 *   lands closest to the same date in the new year.
 * - "date": to the same month and day in the new year (Feb 29 becomes Feb 28).
 */
export type ShiftMode = "weekday" | "date";

/** The same month and day `years` later; Feb 29 becomes Feb 28 in a year that isn't a leap year */
export function addYears(date: IsoDate, years: number): IsoDate {
  const { year, month, day } = parts(date);
  const y = year + years;
  return makeDate(y, month, Math.min(day, daysInMonth(y, month)));
}

/** The whole number of weeks, in days, that comes closest to moving `start` by `years` years */
export function weekShiftDays(start: IsoDate, years: number): number {
  if (!isIsoDate(start)) return years * 364;
  return 7 * Math.round(diffDays(start, addYears(start, years)) / 7);
}

/** Moves one date, leaving blank or invalid dates (rows still being edited) as they are */
export function makeShifter(cal: Calendar, years: number, mode: ShiftMode): (date: IsoDate) => IsoDate {
  const offset = weekShiftDays(cal.startDate, years);
  return (date) => {
    if (!isIsoDate(date)) return date;
    return mode === "weekday" ? addDays(date, offset) : addYears(date, years);
  };
}

/** Moves every year in a title, e.g. "2026-2027" → "2027-2028" and "2026-27" → "2027-28" */
export function shiftTitleYears(title: string, years: number): string {
  return title.replace(/\b(\d{4})(?:(\s*[-–—/]\s*)(\d{2}))?\b/g, (match, first: string, sep?: string, short?: string) => {
    const y = Number(first);
    if (y < 1900 || y > 2999) return match;
    const next = String(y + years);
    if (sep === undefined || short === undefined) return next;
    const end = String((Number(short) + years) % 100).padStart(2, "0");
    return `${next}${sep}${end}`;
  });
}

/** A new calendar with every date moved `years` later. Everything else is kept. */
export function copyToYear(cal: Calendar, years: number, mode: ShiftMode, title?: string): Calendar {
  const shift = makeShifter(cal, years, mode);
  const copy = structuredClone(cal);
  const shiftedTitle = shiftTitleYears(cal.title, years);
  return {
    ...copy,
    id: newId(),
    title: title ?? (shiftedTitle === cal.title ? `${cal.title} (copy)` : shiftedTitle),
    startDate: shift(cal.startDate),
    endDate: shift(cal.endDate),
    skips: copy.skips.map((s) => ({ ...s, date: shift(s.date), ...(s.endDate ? { endDate: shift(s.endDate) } : {}) })),
    resets: copy.resets.map((r) => ({ ...r, date: shift(r.date) })),
    labels: copy.labels.map((l) => ({ ...l, date: shift(l.date) })),
  };
}
