/** Built-in presets, from migrations 0010_presets, 0017_new_presets and 0019_fix_medium_blue */

import type { AppData, ColorSet, LayoutPreset } from "./types";

export const INCH = 72;
export const MM = 72 / 25.4;

export const COLORS = {
  Black: "#000000",
  White: "#ffffff",
  "Dark Gray": "#a9a9a9",
  "Rectory Orange": "#db7734",
  "Dark Blue": "#00008b",
  "Medium Blue": "#0000cd",
} as const;

export function defaultColorSets(): ColorSet[] {
  return [
    {
      id: "preset-black-and-white",
      name: "Black and White",
      title: COLORS.Black,
      line: COLORS.Black,
      innerGrid: COLORS.White,
      label: COLORS["Dark Gray"],
      headerText: COLORS.White,
      date: COLORS.Black,
      letter: COLORS.Black,
      divideHeader: false,
    },
    {
      id: "preset-rectory-colors",
      name: "Rectory Colors",
      title: COLORS["Rectory Orange"],
      line: COLORS["Rectory Orange"],
      innerGrid: COLORS.White,
      label: COLORS["Dark Gray"],
      headerText: COLORS.White,
      date: COLORS["Rectory Orange"],
      letter: COLORS.Black,
      divideHeader: true,
    },
    {
      id: "preset-blue",
      name: "Blue",
      title: COLORS["Dark Blue"],
      line: COLORS["Dark Blue"],
      innerGrid: COLORS.White,
      label: COLORS["Dark Gray"],
      headerText: COLORS.White,
      date: COLORS["Medium Blue"],
      letter: COLORS.Black,
      divideHeader: true,
    },
  ];
}

function layout(id: string, name: string, width: number, height: number, margins: number): LayoutPreset {
  return {
    id,
    name,
    width,
    height,
    margins,
    lineWidth: 1,
    headerFont: "Helvetica-Bold",
    letterFont: "Helvetica",
    dateFont: "Helvetica",
    titleFont: "Helvetica-Bold",
  };
}

export function defaultLayouts(): LayoutPreset[] {
  return [
    layout("preset-letter-landscape-print", "Letter Landscape (Print)", 11 * INCH, 8.5 * INCH, 0.5 * INCH),
    layout("preset-letter-landscape-embedded", "Letter Landscape (Embedded)", 11 * INCH, 8.5 * INCH, 0),
    layout("preset-letter-portrait-print", "Letter Portrait (Print)", 8.5 * INCH, 11 * INCH, 0.5 * INCH),
    layout("preset-letter-portrait-embedded", "Letter Portrait (Embedded)", 8.5 * INCH, 11 * INCH, 0),
    layout("preset-a4-landscape-print", "A4 Landscape (Print)", 297 * MM, 210 * MM, 17 * MM),
    layout("preset-a4-landscape-embedded", "A4 Landscape (Embedded)", 297 * MM, 210 * MM, 0),
    layout("preset-a4-portrait-print", "A4 Portrait (Print)", 210 * MM, 297 * MM, 17 * MM),
    layout("preset-a4-portrait-embedded", "A4 Portrait (Embedded)", 210 * MM, 297 * MM, 0),
  ];
}

export function defaultPrefs(): AppData["prefs"] {
  return {
    monthly: { colorSetId: "preset-black-and-white", layoutId: "preset-letter-landscape-print" },
    onePage: { colorSetId: "preset-black-and-white", layoutId: "preset-letter-portrait-print" },
  };
}

export function defaultAppData(): AppData {
  return {
    version: 1,
    calendars: [],
    colorSets: defaultColorSets(),
    layouts: defaultLayouts(),
    prefs: defaultPrefs(),
  };
}
