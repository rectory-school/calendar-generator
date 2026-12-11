/** A calendar date as "YYYY-MM-DD". JS Date objects never appear in app data. */
export type IsoDate = string;

/** "#rrggbb" */
export type HexColor = string;

export const STANDARD_FONTS = [
  "Helvetica",
  "Helvetica-Bold",
  "Times-Roman",
  "Times-Bold",
  "Courier",
  "Courier-Bold",
] as const;

export type StandardFontName = (typeof STANDARD_FONTS)[number];

export interface SkipRange {
  date: IsoDate;
  endDate?: IsoDate;
}

export interface ResetDay {
  date: IsoDate;
  letter: string;
}

export interface DateLabel {
  date: IsoDate;
  label: string;
}

export interface Calendar {
  id: string;
  title: string;
  startDate: IsoDate;
  endDate: IsoDate;
  /** Monday first, matching Python's date.weekday(): [mon, tue, wed, thu, fri, sat, sun] */
  weekdays: boolean[];
  /** Ordered rotation letters, e.g. ["A", "B", "C"] */
  rotation: string[];
  skips: SkipRange[];
  resets: ResetDay[];
  labels: DateLabel[];
}

export interface ColorSet {
  id: string;
  name: string;
  title: HexColor;
  line: HexColor;
  innerGrid: HexColor;
  headerText: HexColor;
  date: HexColor;
  letter: HexColor;
  label: HexColor;
  divideHeader: boolean;
}

/** All measurements are in PDF points (1/72 inch) */
export interface LayoutPreset {
  id: string;
  name: string;
  width: number;
  height: number;
  margins: number;
  lineWidth: number;
  headerFont: StandardFontName;
  letterFont: StandardFontName;
  dateFont: StandardFontName;
  titleFont: StandardFontName;
}

export interface DisplayPref {
  colorSetId: string;
  layoutId: string;
}

export interface AppData {
  version: 1;
  calendars: Calendar[];
  colorSets: ColorSet[];
  layouts: LayoutPreset[];
  prefs: {
    monthly: DisplayPref;
    onePage: DisplayPref;
  };
}

export interface GridItem {
  date: IsoDate;
  letter: string | null;
  label: string | null;
}

export interface CalendarGrid {
  title: string;
  /** "Monday", "Tuesday", ... for just the weekdays in use */
  headers: string[];
  grid: (GridItem | null)[][];
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
