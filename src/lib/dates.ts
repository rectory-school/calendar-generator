/**
 * Timezone-free date helpers. Dates are "YYYY-MM-DD" strings; arithmetic is done in UTC
 * so DST and local offsets can never shift a day.
 */

import type { IsoDate } from "./types";

const MS_PER_DAY = 86_400_000;

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const MONTH_ABBR = MONTH_NAMES.map((m) => m.slice(0, 3));

/** Indexed Monday = 0, matching Python's date.weekday() */
export const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string") return false;
  const m = ISO_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysInMonth(y, mo);
}

/** Like Date.UTC, but years 0-99 stay as they are instead of becoming 1900-1999 */
function utcMs(year: number, month: number, day: number): number {
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  return d.getTime();
}

export function toUtcMs(date: IsoDate): number {
  const m = ISO_RE.exec(date);
  if (!m) throw new Error(`Invalid date: ${date}`);
  return utcMs(Number(m[1]), Number(m[2]), Number(m[3]));
}

export function fromUtcMs(ms: number): IsoDate {
  const d = new Date(ms);
  return makeDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function makeDate(year: number, month: number, day: number): IsoDate {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parts(date: IsoDate): { year: number; month: number; day: number } {
  const ms = toUtcMs(date);
  const d = new Date(ms);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return fromUtcMs(toUtcMs(date) + days * MS_PER_DAY);
}

/** b - a in whole days */
export function diffDays(a: IsoDate, b: IsoDate): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / MS_PER_DAY);
}

/** Monday = 0 ... Sunday = 6 */
export function weekday(date: IsoDate): number {
  return (new Date(toUtcMs(date)).getUTCDay() + 6) % 7;
}

export function daysInMonth(year: number, month: number): number {
  // Day 0 of the next month is the last day of this one
  return new Date(utcMs(year, month + 1, 0)).getUTCDate();
}

/** Inclusive list of every date from start to end */
export function eachDay(start: IsoDate, end: IsoDate): IsoDate[] {
  const out: IsoDate[] = [];
  const total = diffDays(start, end) + 1;
  for (let i = 0; i < total; i++) out.push(addDays(start, i));
  return out;
}

export function today(): IsoDate {
  const d = new Date();
  return makeDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** strftime("%B %Y") */
export function monthYearTitle(year: number, month: number): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** strftime("%b %d, %Y") */
export function shortDate(date: IsoDate): string {
  const { year, month, day } = parts(date);
  return `${MONTH_ABBR[month - 1]} ${String(day).padStart(2, "0")}, ${year}`;
}

/** Friendly display, e.g. "Mon, Sep 7, 2026" ("no date" for a blank or invalid one) */
export function displayDate(date: IsoDate): string {
  if (!isIsoDate(date)) return "no date";
  const { year, month, day } = parts(date);
  return `${WEEKDAY_NAMES[weekday(date)].slice(0, 3)}, ${MONTH_ABBR[month - 1]} ${day}, ${year}`;
}
