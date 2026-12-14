/** Validation rules, from the Django model clean() methods and CustomCalendarForm */

import { diffDays, isIsoDate } from "./dates";
import { getDateLetterMap, MAX_RANGE_DAYS } from "./rotation";
import type { Calendar, IsoDate } from "./types";

export interface CalendarErrors {
  title: string[];
  dates: string[];
  weekdays: string[];
  rotation: string[];
  /** Per-row errors, indexed like the calendar's arrays */
  skips: string[][];
  resets: string[][];
  labels: string[][];
}

export function hasErrors(e: CalendarErrors): boolean {
  return (
    e.title.length > 0 ||
    e.dates.length > 0 ||
    e.weekdays.length > 0 ||
    e.rotation.length > 0 ||
    [...e.skips, ...e.resets, ...e.labels].some((row) => row.length > 0)
  );
}

function duplicates(values: string[]): Set<string> {
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) dupes.add(v);
    seen.add(v);
  }
  return dupes;
}

export function validateCalendar(cal: Calendar): CalendarErrors {
  const e: CalendarErrors = {
    title: [],
    dates: [],
    weekdays: [],
    rotation: [],
    skips: cal.skips.map(() => []),
    resets: cal.resets.map(() => []),
    labels: cal.labels.map(() => []),
  };

  if (!cal.title.trim()) e.title.push("Title is required");

  const datesOk = isIsoDate(cal.startDate) && isIsoDate(cal.endDate);
  if (!datesOk) e.dates.push("Start and end dates are required");
  else if (cal.startDate > cal.endDate) e.dates.push("End date must be after start date");
  else if (diffDays(cal.startDate, cal.endDate) > MAX_RANGE_DAYS) {
    e.dates.push("A calendar can be at most 10 years long");
  }

  if (!cal.weekdays.some(Boolean)) e.weekdays.push("Choose at least one day of the week");

  if (cal.rotation.some((l) => l.trim().length !== 1)) {
    e.rotation.push("Each rotation day must be exactly one character");
  }
  const rotationDupes = duplicates(cal.rotation);
  if (rotationDupes.size) e.rotation.push(`Repeated rotation days: ${[...rotationDupes].join(", ")}`);

  // Dates that are actually on the calendar (in range, on an enabled weekday). Rows aren't
  // checked against them while the calendar's own dates are wrong.
  const datesValid = e.dates.length === 0;
  const onCalendar = datesValid ? getDateLetterMap(cal) : new Map<IsoDate, string | null>();

  const skipDupes = duplicates(cal.skips.map((s) => s.date));
  cal.skips.forEach((s, i) => {
    if (!isIsoDate(s.date)) e.skips[i].push("Date is required");
    else if (s.endDate && isIsoDate(s.endDate) && s.date >= s.endDate) {
      e.skips[i].push("End date must be after start date");
    }
    if (skipDupes.has(s.date)) e.skips[i].push("Another skip starts on this date");
  });

  const resetDupes = duplicates(cal.resets.map((r) => r.date));
  cal.resets.forEach((r, i) => {
    if (!isIsoDate(r.date)) e.resets[i].push("Date is required");
    else if (datesValid && !onCalendar.has(r.date)) e.resets[i].push("Date is not a day on this calendar");
    if (!cal.rotation.includes(r.letter)) e.resets[i].push("Choose a day from the rotation");
    if (resetDupes.has(r.date)) e.resets[i].push("Another reset is on this date");
  });

  const labelDupes = duplicates(cal.labels.map((l) => l.date));
  cal.labels.forEach((l, i) => {
    if (!isIsoDate(l.date)) e.labels[i].push("Date is required");
    else if (datesValid && !onCalendar.has(l.date)) e.labels[i].push("Date is not a day on this calendar");
    if (!l.label.trim()) e.labels[i].push("Label is required");
    if (l.label.length > 64) e.labels[i].push("Label must be 64 characters or fewer");
    if (labelDupes.has(l.date)) e.labels[i].push("Another label is on this date");
  });

  return e;
}

/** CustomCalendarForm */
export function validateCustomRange(cal: Calendar, title: string, start: IsoDate, end: IsoDate): string[] {
  const errors: string[] = [];
  if (!title.trim()) errors.push("Title is required");
  if (!isIsoDate(start) || !isIsoDate(end)) {
    errors.push("Start and end dates are required");
    return errors;
  }
  if (start > cal.endDate) errors.push("Start date must be before the calendar's end date");
  if (end < cal.startDate) errors.push("End date must be after the calendar's start date");
  if (diffDays(start, end) < 1) errors.push("End date must be after start date");
  else if (diffDays(start, end) > MAX_RANGE_DAYS) errors.push("A range can be at most 10 years long");
  return errors;
}
