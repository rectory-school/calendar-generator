/** Validation rules, from the Django model clean() methods and CustomCalendarForm */

import { diffDays, isIsoDate } from "./dates";
import { getDateLetterMap, MAX_RANGE_DAYS } from "./rotation";
import { STANDARD_FONTS, type AppData, type Calendar, type ColorSet, type IsoDate } from "./types";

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

// ---------------------------------------------------------------------------
// Structural validation of imported JSON
// ---------------------------------------------------------------------------

export class ImportError extends Error {}

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function req(cond: boolean, path: string, msg: string): void {
  if (!cond) throw new ImportError(`${path}: ${msg}`);
}

const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isHex = (v: unknown) => isStr(v) && /^#[0-9a-f]{6}$/i.test(v);
/** Saved calendars may hold a date the user has cleared and not yet re-entered */
const isDateOrBlank = (v: unknown) => v === "" || isIsoDate(v);
const DATE_MSG = "must be a YYYY-MM-DD date or blank";
const isFont = (v: unknown) => isStr(v) && (STANDARD_FONTS as readonly string[]).includes(v);

export function assertCalendar(c: unknown, path: string): asserts c is Calendar {
  req(isObj(c), path, "must be an object");
  const o = c as Obj;
  req(isStr(o.id), `${path}.id`, "must be a string");
  req(isStr(o.title), `${path}.title`, "must be a string");
  req(isDateOrBlank(o.startDate), `${path}.startDate`, DATE_MSG);
  req(isDateOrBlank(o.endDate), `${path}.endDate`, DATE_MSG);
  req(
    Array.isArray(o.weekdays) && o.weekdays.length === 7 && o.weekdays.every((w) => typeof w === "boolean"),
    `${path}.weekdays`,
    "must be 7 true/false values",
  );
  req(Array.isArray(o.rotation) && o.rotation.every(isStr), `${path}.rotation`, "must be a list of letters");

  req(Array.isArray(o.skips), `${path}.skips`, "must be a list");
  (o.skips as unknown[]).forEach((s, i) => {
    const p = `${path}.skips[${i}]`;
    req(isObj(s) && isDateOrBlank(s.date), `${p}.date`, DATE_MSG);
    const end = (s as Obj).endDate;
    req(end === undefined || end === null || isDateOrBlank(end), `${p}.endDate`, DATE_MSG);
  });

  req(Array.isArray(o.resets), `${path}.resets`, "must be a list");
  (o.resets as unknown[]).forEach((r, i) => {
    const p = `${path}.resets[${i}]`;
    req(isObj(r) && isDateOrBlank(r.date), `${p}.date`, DATE_MSG);
    req(isStr((r as Obj).letter), `${p}.letter`, "must be a string");
  });

  req(Array.isArray(o.labels), `${path}.labels`, "must be a list");
  (o.labels as unknown[]).forEach((l, i) => {
    const p = `${path}.labels[${i}]`;
    req(isObj(l) && isDateOrBlank(l.date), `${p}.date`, DATE_MSG);
    req(isStr((l as Obj).label), `${p}.label`, "must be a string");
  });
}

export function assertColorSet(c: unknown, path: string): asserts c is ColorSet {
  req(isObj(c), path, "must be an object");
  const cs = c as Obj;
  req(isStr(cs.id) && isStr(cs.name), path, "needs an id and name");
  for (const key of ["title", "line", "innerGrid", "headerText", "date", "letter", "label"]) {
    req(isHex(cs[key]), `${path}.${key}`, "must be a #rrggbb color");
  }
  req(typeof cs.divideHeader === "boolean", `${path}.divideHeader`, "must be true/false");
}

export function assertColorSets(list: unknown): asserts list is ColorSet[] {
  req(Array.isArray(list), "colorSets", "must be a list");
  (list as unknown[]).forEach((c, i) => assertColorSet(c, `colorSets[${i}]`));
}

export function assertAppData(d: unknown): asserts d is AppData {
  req(isObj(d), "file", "is not a calendar generator backup");
  const o = d as Obj;
  req(o.version === 1, "version", `unsupported version ${String(o.version)}`);

  req(Array.isArray(o.calendars), "calendars", "must be a list");
  (o.calendars as unknown[]).forEach((c, i) => assertCalendar(c, `calendars[${i}]`));

  assertColorSets(o.colorSets);

  req(Array.isArray(o.layouts), "layouts", "must be a list");
  (o.layouts as unknown[]).forEach((l, i) => {
    const p = `layouts[${i}]`;
    req(isObj(l), p, "must be an object");
    const lo = l as Obj;
    req(isStr(lo.id) && isStr(lo.name), p, "needs an id and name");
    for (const key of ["width", "height", "margins", "lineWidth"]) {
      req(isNum(lo[key]) && (lo[key] as number) >= 0, `${p}.${key}`, "must be a positive number");
    }
    for (const key of ["headerFont", "letterFont", "dateFont", "titleFont"]) {
      req(isFont(lo[key]), `${p}.${key}`, `must be one of ${STANDARD_FONTS.join(", ")}`);
    }
  });

  req(isObj(o.prefs), "prefs", "must be an object");
  for (const key of ["monthly", "onePage"]) {
    const pref = (o.prefs as Obj)[key];
    req(isObj(pref) && isStr(pref.colorSetId) && isStr(pref.layoutId), `prefs.${key}`, "is invalid");
  }
}
