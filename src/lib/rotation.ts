/** Day rotation logic, ported from calendar_generator/models.py (Calendar / SkipDate) */

import { addDays, diffDays, eachDay, isIsoDate, weekday } from "./dates";
import type { Calendar, IsoDate, SkipRange } from "./types";

/*
 * Saved calendars can hold rows that are still being edited, e.g. a cleared date (""). Those rows
 * are left out here, so every view keeps working while the editor flags them.
 */

/** SkipDate.get_all_days: every date in the (inclusive) skip range */
export function skipRangeDays(skip: SkipRange): IsoDate[] {
  if (!isIsoDate(skip.date)) return [];
  let total = 1;
  if (skip.endDate && isIsoDate(skip.endDate)) total = diffDays(skip.date, skip.endDate) + 1;

  const out: IsoDate[] = [];
  for (let i = 0; i < total; i++) out.push(addDays(skip.date, i));
  return out;
}

/** Calendar.get_all_skip_days */
export function getSkipDates(cal: Calendar): Set<IsoDate> {
  const out = new Set<IsoDate>();
  for (const skip of cal.skips) {
    for (const d of skipRangeDays(skip)) out.add(d);
  }
  return out;
}

/** Calendar.get_all_reset_days: date -> letter (resets to letters not in the rotation are ignored) */
export function getResetMap(cal: Calendar): Map<IsoDate, string> {
  const out = new Map<IsoDate, string>();
  for (const reset of cal.resets) {
    if (isIsoDate(reset.date) && cal.rotation.includes(reset.letter)) out.set(reset.date, reset.letter);
  }
  return out;
}

/**
 * The longest calendar or custom range, in days. Typing a year one digit at a time passes through
 * years like 0002, and working out ~2,000 years of days on each keystroke freezes the page.
 */
export const MAX_RANGE_DAYS = 10 * 366;

/** Calendar.get_all_days: every date in range that falls on an enabled weekday, skipped or not */
export function getAllDays(cal: Calendar): IsoDate[] {
  if (!isIsoDate(cal.startDate) || !isIsoDate(cal.endDate) || cal.startDate > cal.endDate) return [];
  if (diffDays(cal.startDate, cal.endDate) > MAX_RANGE_DAYS) return [];
  return eachDay(cal.startDate, cal.endDate).filter((d) => cal.weekdays[weekday(d)]);
}

/**
 * Calendar.get_date_letter_map: every date that should be on the calendar mapped to its
 * rotation letter, or null for skipped days (and every day when there is no rotation).
 */
export function getDateLetterMap(cal: Calendar): Map<IsoDate, string | null> {
  const out = new Map<IsoDate, string | null>();
  const rotation = cal.rotation;

  if (rotation.length === 0) {
    for (const d of getAllDays(cal)) out.set(d, null);
    return out;
  }

  const skips = getSkipDates(cal);
  const resets = getResetMap(cal);

  let i = 0;
  for (const d of getAllDays(cal)) {
    const reset = resets.get(d);
    if (reset !== undefined) {
      // If we're resetting on this date, override the index to that day
      i = rotation.indexOf(reset);
    }

    const letter = rotation[i % rotation.length];

    if (skips.has(d)) {
      out.set(d, null);
      continue;
    }

    i += 1;
    out.set(d, letter);
  }

  return out;
}

/** Calendar.get_arbitrary_labels */
export function getLabelMap(cal: Calendar): Map<IsoDate, string> {
  const out = new Map<IsoDate, string>();
  for (const l of cal.labels) if (isIsoDate(l.date)) out.set(l.date, l.label);
  return out;
}
