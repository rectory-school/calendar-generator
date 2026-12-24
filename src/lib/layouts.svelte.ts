/** The layouts picked for PDFs. Kept while the page is open, not saved. */

import { defaultLayouts } from "./presets";
import type { LayoutPreset } from "./types";

export const LAYOUTS = defaultLayouts();

export const picked = $state({
  monthly: "preset-letter-landscape-print",
  onePage: "preset-letter-portrait-print",
});

export function layout(id: string): LayoutPreset {
  return LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];
}
