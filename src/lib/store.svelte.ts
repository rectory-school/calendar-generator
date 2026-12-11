/** The single reactive app store, autosaved to localStorage */

import { today } from "./dates";
import { defaultColorSets, defaultLayouts, defaultPrefs } from "./presets";
import {
  copyCalendar,
  downloadText,
  EXPORTED_KEY,
  loadApp,
  parseImport,
  saveApp,
  serializeApp,
  serializeCalendar,
} from "./storage";
import { newId, type AppData, type Calendar, type ColorSet, type LayoutPreset } from "./types";

class AppStore {
  data = $state<AppData>(loadApp(localStorage));
  lastExported = $state<string | null>(localStorage.getItem(EXPORTED_KEY));

  /** True when the data has changed since the last full export */
  unexported = $derived(JSON.stringify(this.data) !== this.lastExported);

  constructor() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    $effect.root(() => {
      $effect(() => {
        const snapshot = $state.snapshot(this.data) as AppData;
        clearTimeout(timer);
        timer = setTimeout(() => saveApp(localStorage, snapshot), 300);
      });
    });

    // Ask the browser not to evict our storage
    navigator.storage?.persist?.().catch(() => {});
  }

  calendar(id: string): Calendar | undefined {
    return this.data.calendars.find((c) => c.id === id);
  }

  colorSet(id: string): ColorSet {
    return this.data.colorSets.find((c) => c.id === id) ?? this.data.colorSets[0];
  }

  layout(id: string): LayoutPreset {
    return this.data.layouts.find((l) => l.id === id) ?? this.data.layouts[0];
  }

  newCalendar(): Calendar {
    const year = new Date().getFullYear();
    const cal: Calendar = {
      id: newId(),
      title: `${year}-${year + 1}`,
      startDate: `${year}-09-01`,
      endDate: `${year + 1}-06-15`,
      weekdays: [true, true, true, true, true, false, false],
      rotation: ["A", "B", "C", "D", "E", "F"],
      skips: [],
      resets: [],
      labels: [],
    };
    this.data.calendars.unshift(cal);
    return cal;
  }

  duplicateCalendar(id: string): Calendar | undefined {
    const original = this.calendar(id);
    if (!original) return;
    const copy = copyCalendar($state.snapshot(original) as Calendar);
    this.data.calendars.unshift(copy);
    return copy;
  }

  deleteCalendar(id: string): void {
    this.data.calendars = this.data.calendars.filter((c) => c.id !== id);
  }

  exportAll(): void {
    const text = serializeApp($state.snapshot(this.data) as AppData);
    downloadText(`calendar-generator-backup-${today()}.json`, text);
    const marker = JSON.stringify(this.data);
    localStorage.setItem(EXPORTED_KEY, marker);
    this.lastExported = marker;
  }

  exportCalendar(id: string): void {
    const cal = this.calendar(id);
    if (!cal) return;
    downloadText(`${cal.title} - calendar.json`, serializeCalendar($state.snapshot(cal) as Calendar));
  }

  /**
   * Import a file. A full backup replaces everything (after confirm); a single calendar
   * is added alongside the others. Returns a message for the user.
   */
  importText(text: string, confirmReplace: () => boolean): string {
    const parsed = parseImport(text);

    if (parsed.kind === "calendar") {
      const cal = this.data.calendars.some((c) => c.id === parsed.calendar.id)
        ? copyCalendar(parsed.calendar, parsed.calendar.title)
        : parsed.calendar;
      this.data.calendars.unshift(cal);
      return `Imported calendar "${cal.title}"`;
    }

    if (!confirmReplace()) return "Import cancelled";
    this.data = parsed.data;
    const marker = JSON.stringify(this.data);
    localStorage.setItem(EXPORTED_KEY, marker);
    this.lastExported = marker;
    return `Imported ${parsed.data.calendars.length} calendar(s) and presets`;
  }

  restoreDefaultPresets(): void {
    this.data.colorSets = defaultColorSets();
    this.data.layouts = defaultLayouts();
    this.data.prefs = defaultPrefs();
  }
}

export const store = new AppStore();
