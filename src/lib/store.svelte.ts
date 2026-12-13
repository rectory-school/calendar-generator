/** The single reactive app store, autosaved to localStorage */

import { copyToYear, type ShiftMode } from "./copyYear";
import { today } from "./dates";
import { defaultColorSets, defaultLayouts, defaultPrefs } from "./presets";
import {
  copyCalendar,
  downloadText,
  EXPORTED_KEY,
  listRecovered,
  loadApp,
  parseImport,
  saveApp,
  serializeApp,
  serializeCalendar,
  serializeColorSets,
  type RecoveredData,
} from "./storage";
import { newId, type AppData, type Calendar, type ColorSet, type LayoutPreset } from "./types";

const loaded = loadApp(localStorage);

class AppStore {
  data = $state<AppData>(loaded.data);

  /** Saved data that couldn't be read, set aside so the user can download it */
  recovered = $state<RecoveredData[]>(listRecovered(localStorage));

  /** Why the saved data couldn't be read this time, if it couldn't */
  loadError = loaded.unreadable?.error ?? null;

  /**
   * Off when unreadable data couldn't be set aside: saving would destroy the only copy.
   * Discarding that copy turns saving back on.
   */
  canSave = $state(!loaded.unreadable || loaded.unreadable.savedAs !== null);

  /** Why the last save to this browser failed (e.g. storage is full), or null if it worked */
  saveError = $state<string | null>(null);

  lastExported = $state<string | null>(localStorage.getItem(EXPORTED_KEY));

  /** True when the data has changed since the last full export */
  unexported = $derived(JSON.stringify(this.data) !== this.lastExported);

  constructor() {
    if (loaded.unreadable && loaded.unreadable.savedAs === null) {
      this.recovered.push({ key: null, text: loaded.unreadable.text, when: new Date().toISOString() });
    }

    // Saves are batched for 300ms, and sent at once when the page is closed or hidden
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: AppData | null = null;
    const flush = () => {
      clearTimeout(timer);
      if (!pending) return;
      const data = pending;
      pending = null;
      try {
        saveApp(localStorage, data);
        this.saveError = null;
      } catch (err) {
        console.error("Could not save", err);
        this.saveError = (err as Error).message || String(err);
      }
    };

    $effect.root(() => {
      $effect(() => {
        const snapshot = $state.snapshot(this.data) as AppData;
        if (!this.canSave) return;
        pending = snapshot;
        clearTimeout(timer);
        timer = setTimeout(flush, 300);
      });
    });
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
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

  /** Copy a calendar with every date moved `years` later, e.g. 2026-2027 → 2027-2028 */
  copyCalendarToYear(id: string, years: number, mode: ShiftMode, title: string): Calendar | undefined {
    const original = this.calendar(id);
    if (!original) return;
    const copy = copyToYear($state.snapshot(original) as Calendar, years, mode, title);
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

  exportColorSet(id: string): void {
    const cs = this.data.colorSets.find((c) => c.id === id);
    if (!cs) return;
    downloadText(`${cs.name} - colors.json`, serializeColorSets([$state.snapshot(cs) as ColorSet]));
  }

  /** Add color sets alongside the existing ones. Returns a message for the user. */
  addColorSets(colorSets: ColorSet[]): string {
    for (const cs of colorSets) {
      const taken = this.data.colorSets.some((c) => c.id === cs.id);
      this.data.colorSets.push(taken ? { ...cs, id: newId() } : cs);
    }
    const names = colorSets.map((c) => `"${c.name}"`).join(", ");
    return `Imported ${colorSets.length === 1 ? "color set" : "color sets"} ${names}`;
  }

  /**
   * Import a file. A full backup replaces everything (after confirm); a single calendar
   * or color sets are added alongside the others. Returns a message for the user.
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

    if (parsed.kind === "colorSets") return this.addColorSets(parsed.colorSets);

    if (!confirmReplace()) return "Import cancelled";
    this.data = parsed.data;
    const marker = JSON.stringify(this.data);
    localStorage.setItem(EXPORTED_KEY, marker);
    this.lastExported = marker;
    return `Imported ${parsed.data.calendars.length} calendar(s) and presets`;
  }

  downloadRecovered(r: RecoveredData): void {
    downloadText(`calendar-generator-unreadable-${r.when.slice(0, 10)}.json`, r.text);
  }

  discardRecovered(r: RecoveredData): void {
    if (r.key) localStorage.removeItem(r.key);
    else this.canSave = true;
    this.recovered = this.recovered.filter((x) => x !== r);
  }

  restoreDefaultPresets(): void {
    this.data.colorSets = defaultColorSets();
    this.data.layouts = defaultLayouts();
    this.data.prefs = defaultPrefs();
  }
}

export const store = new AppStore();
