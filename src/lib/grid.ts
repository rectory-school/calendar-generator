/** Calendar grid generation, ported from calendar_generator/grids.py */

import {
  addDays,
  diffDays,
  monthYearTitle,
  parts,
  shortDate,
  WEEKDAY_NAMES,
  weekday,
} from "./dates";
import type { CalendarGrid, GridItem, IsoDate } from "./types";

export interface GridOptions {
  letterMap: Map<IsoDate, string | null>;
  labelMap: Map<IsoDate, string>;
  start: IsoDate;
  end: IsoDate;
  /** Monday = 0 ... Sunday = 6. Defaults to Sunday, as in the original. */
  weekStart?: number;
  customTitle?: string | null;
}

/** The weekdays used by all the dates together */
function usedWeekdays(opts: GridOptions): Set<number> {
  const out = new Set<number>();
  for (const d of opts.letterMap.keys()) out.add(weekday(d));
  for (const d of opts.labelMap.keys()) out.add(weekday(d));
  return out;
}

export function gridTitle(start: IsoDate, end: IsoDate, customTitle?: string | null): string {
  if (customTitle) return customTitle;

  const s = parts(start);
  const e = parts(end);
  if (s.year === e.year && s.month === e.month) return monthYearTitle(s.year, s.month);

  return `${shortDate(start)} to ${shortDate(end)}`;
}

export function getGrid(opts: GridOptions): CalendarGrid {
  const weekStart = opts.weekStart ?? 6;
  const used = usedWeekdays(opts);

  // Equivalent of calendar.Calendar(firstweekday=weekStart).iterweekdays(), filtered to used days
  const orderedWeekdays: number[] = [];
  for (let i = 0; i < 7; i++) {
    const wd = (weekStart + i) % 7;
    if (used.has(wd)) orderedWeekdays.push(wd);
  }

  const out: CalendarGrid = {
    title: gridTitle(opts.start, opts.end, opts.customTitle),
    headers: orderedWeekdays.map((wd) => WEEKDAY_NAMES[wd]),
    grid: [],
  };

  if (orderedWeekdays.length === 0) return out;

  // Walk forwards until we hit a day of the week we care about (the Jan 2022 fix),
  // then backwards to the first column's weekday
  let internalStart = opts.start;
  while (!orderedWeekdays.includes(weekday(internalStart))) {
    internalStart = addDays(internalStart, 1);
  }

  const firstWeekday = orderedWeekdays[0];
  while (weekday(internalStart) !== firstWeekday) {
    internalStart = addDays(internalStart, -1);
  }

  // The column offset from the first column's date. The Python version used the column index,
  // which only works when the used weekdays are contiguous (e.g. Mon-Fri).
  const columnOffsets = orderedWeekdays.map((wd) => (wd - firstWeekday + 7) % 7);

  // The plus one is for the Jan 2022 edge condition; empty rows are dropped below
  const totalWeeks = Math.ceil(diffDays(internalStart, opts.end) / 7) + 1;

  for (let week = 0; week < totalWeeks; week++) {
    const weekStartDate = addDays(internalStart, week * 7);

    const row: (GridItem | null)[] = columnOffsets.map((offset) => {
      const d = addDays(weekStartDate, offset);
      if (d < opts.start || d > opts.end) return null;

      return {
        date: d,
        letter: opts.letterMap.get(d) ?? null,
        label: opts.labelMap.get(d) ?? null,
      };
    });

    // Don't keep phantom rows that are completely outside the range
    if (row.some((item) => item !== null)) out.grid.push(row);
  }

  return out;
}
