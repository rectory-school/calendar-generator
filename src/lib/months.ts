import { daysInMonth, makeDate, parts } from "./dates";
import { getGrid } from "./grid";
import { getDateLetterMap, getLabelMap } from "./rotation";
import type { Calendar, CalendarGrid, IsoDate } from "./types";

export interface YearMonth {
  year: number;
  month: number;
}

/** Sorted unique months touched by either map */
export function monthsUsed(
  letterMap: Map<IsoDate, unknown>,
  labelMap: Map<IsoDate, unknown>,
): YearMonth[] {
  const keys = new Set<string>();
  for (const d of [...letterMap.keys(), ...labelMap.keys()]) keys.add(d.slice(0, 7));

  return [...keys].sort().map((k) => {
    const { year, month } = parts(`${k}-01`);
    return { year, month };
  });
}

export function monthRange(year: number, month: number): { start: IsoDate; end: IsoDate } {
  return {
    start: makeDate(year, month, 1),
    end: makeDate(year, month, daysInMonth(year, month)),
  };
}

export interface MonthGridData extends YearMonth {
  start: IsoDate;
  end: IsoDate;
  grid: CalendarGrid;
}

/** One grid per month used by the calendar */
export function calendarMonthGrids(cal: Calendar): MonthGridData[] {
  const letterMap = getDateLetterMap(cal);
  const labelMap = getLabelMap(cal);

  return monthsUsed(letterMap, labelMap).map(({ year, month }) => {
    const { start, end } = monthRange(year, month);
    return { year, month, start, end, grid: getGrid({ letterMap, labelMap, start, end }) };
  });
}
