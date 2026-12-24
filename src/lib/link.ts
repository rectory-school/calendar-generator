/**
 * A calendar as URL parameters. The address bar is the only place a calendar is kept, so bookmarks
 * from older releases must stay readable: change the format only under a new version number.
 *
 *   v=1&title=2026-2027&start=2026-09-08&end=2027-06-04&days=12345&day=A&day=B
 *     &skip=2026-11-25.2026-11-27&reset=2027-01-04.A&label=2026-11-25.Thanksgiving&settingspage=0&z=1
 *
 * z=1 is always last, so that a link cut short (by an email, say) is refused instead of
 * quietly losing holidays.
 */

import { isIsoDate } from "./dates";
import type { Calendar, IsoDate } from "./types";

export function encodeCalendar(cal: Calendar): string {
  const p = new URLSearchParams({
    v: "1",
    title: cal.title,
    start: cal.startDate,
    end: cal.endDate,
    days: cal.weekdays.map((on, i) => (on ? i + 1 : "")).join(""),
  });
  for (const letter of cal.rotation) p.append("day", letter);
  for (const s of cal.skips) p.append("skip", s.endDate ? `${s.date}.${s.endDate}` : s.date);
  for (const r of cal.resets) p.append("reset", `${r.date}.${r.letter}`);
  for (const l of cal.labels) p.append("label", `${l.date}.${l.label}`);
  if (cal.hideSettingsPage) p.append("settingspage", "0");
  p.append("z", "1");
  return p.toString();
}

/** A date may be blank: one the user has cleared and not yet re-entered */
function date(value: string | null): IsoDate {
  if (value === "" || isIsoDate(value)) return value as IsoDate;
  throw new Error(`"${value ?? ""}" is not a date`);
}

/** Splits "date.rest" at the first dot */
function dated(value: string): [IsoDate, string] {
  const dot = value.indexOf(".");
  if (dot < 0) return [date(value), ""];
  return [date(value.slice(0, dot)), value.slice(dot + 1)];
}

export function decodeCalendar(query: string): Calendar {
  const p = new URLSearchParams(query);
  if (p.get("v") !== "1") throw new Error("It was made by a different version of this app");
  if ([...p.keys()].at(-1) !== "z" || p.get("z") !== "1") throw new Error("It is incomplete");

  const days = p.get("days") ?? "";
  const cal: Calendar = {
    title: p.get("title") ?? "",
    startDate: date(p.get("start")),
    endDate: date(p.get("end")),
    weekdays: [1, 2, 3, 4, 5, 6, 7].map((n) => days.includes(String(n))),
    rotation: p.getAll("day"),
    skips: p.getAll("skip").map((v) => {
      const [start, end] = dated(v);
      return end ? { date: start, endDate: date(end) } : { date: start };
    }),
    resets: p.getAll("reset").map((v) => {
      const [on, letter] = dated(v);
      return { date: on, letter };
    }),
    labels: p.getAll("label").map((v) => {
      const [on, label] = dated(v);
      return { date: on, label };
    }),
  };
  if (p.get("settingspage") === "0") cal.hideSettingsPage = true;
  return cal;
}

export function newCalendar(year = new Date().getFullYear()): Calendar {
  return {
    title: `${year}-${year + 1}`,
    startDate: `${year}-09-01`,
    endDate: `${year + 1}-06-15`,
    weekdays: [true, true, true, true, true, false, false],
    rotation: ["A", "B", "C", "D", "E", "F"],
    skips: [],
    resets: [],
    labels: [],
  };
}

/**
 * The school year after the open calendar's, with its rotation, which rarely changes, and its PDF
 * settings. Without a calendar or a start date to go by, the dates are newCalendar's.
 */
export function nextCalendar(current: Calendar | null): Calendar {
  if (!current) return newCalendar();
  const [year, month] = current.startDate.split("-").map(Number);
  // A calendar starting before July belongs to the school year that began the fall before
  const next = month ? newCalendar(month < 7 ? year : year + 1) : newCalendar();
  if (current.hideSettingsPage) next.hideSettingsPage = true;
  return { ...next, rotation: current.rotation };
}
