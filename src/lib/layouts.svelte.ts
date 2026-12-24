/** The choices made for PDFs. Kept while the page is open, not saved. */

import { defaultLayouts } from "./presets";
import type { LayoutPreset } from "./types";

export const LAYOUTS = defaultLayouts();

export const picked = $state({
  monthly: "preset-letter-landscape-print",
  onePage: "preset-letter-portrait-print",
});

/** Whether calendar PDFs end with the settings page */
export const include = $state({ settings: true });

export function layout(id: string): LayoutPreset {
  return LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];
}
