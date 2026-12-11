/** Serialization, import/export and persistence (pure functions; the reactive store wraps these) */

import { defaultAppData } from "./presets";
import { newId, type AppData, type Calendar, type ColorSet } from "./types";
import { assertAppData, assertCalendar, assertColorSets, ImportError } from "./validation";

export const STORAGE_KEY = "calendar-generator";
export const EXPORTED_KEY = "calendar-generator:last-exported";

export interface CalendarExport {
  kind: "calendar";
  version: 1;
  calendar: Calendar;
}

export interface ColorSetsExport {
  kind: "colorSets";
  version: 1;
  colorSets: ColorSet[];
}

export type ParsedImport =
  | { kind: "app"; data: AppData }
  | { kind: "calendar"; calendar: Calendar }
  | { kind: "colorSets"; colorSets: ColorSet[] };

export const RECOVERY_PREFIX = "calendar-generator:unreadable:";

/** Used for a layout size that was saved blank */
const LAYOUT_NUMBER_DEFAULTS = { width: 11 * 72, height: 8.5 * 72, margins: 0, lineWidth: 1 } as const;

/** Upgrades and repairs before validation. There is only version 1 so far. */
function migrate(raw: unknown): unknown {
  // Earlier builds saved a cleared number box as null
  const layouts = (raw as { layouts?: unknown } | null)?.layouts;
  if (Array.isArray(layouts)) {
    for (const l of layouts) {
      if (typeof l !== "object" || l === null) continue;
      for (const [key, fallback] of Object.entries(LAYOUT_NUMBER_DEFAULTS)) {
        if ((l as Record<string, unknown>)[key] === null) (l as Record<string, unknown>)[key] = fallback;
      }
    }
  }
  return raw;
}

export function serializeApp(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function serializeCalendar(calendar: Calendar): string {
  const out: CalendarExport = { kind: "calendar", version: 1, calendar };
  return JSON.stringify(out, null, 2);
}

export function serializeColorSets(colorSets: ColorSet[]): string {
  const out: ColorSetsExport = { kind: "colorSets", version: 1, colorSets };
  return JSON.stringify(out, null, 2);
}

/** Parse an imported file: a full backup, a single calendar, or color sets */
export function parseImport(text: string): ParsedImport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError("This file is not valid JSON");
  }

  if (typeof raw === "object" && raw !== null && (raw as { kind?: unknown }).kind === "calendar") {
    const c = raw as { version?: unknown; calendar?: unknown };
    if (c.version !== 1) throw new ImportError(`Unsupported calendar file version ${String(c.version)}`);
    assertCalendar(c.calendar, "calendar");
    return { kind: "calendar", calendar: normalizeCalendar(c.calendar) };
  }

  if (typeof raw === "object" && raw !== null && (raw as { kind?: unknown }).kind === "colorSets") {
    const c = raw as { version?: unknown; colorSets?: unknown };
    if (c.version !== 1) throw new ImportError(`Unsupported color set file version ${String(c.version)}`);
    assertColorSets(c.colorSets);
    return { kind: "colorSets", colorSets: c.colorSets };
  }

  const data = migrate(raw);
  assertAppData(data);
  return { kind: "app", data: { ...data, calendars: data.calendars.map(normalizeCalendar) } };
}

function normalizeCalendar(c: Calendar): Calendar {
  return {
    ...c,
    skips: c.skips.map((s) => (s.endDate ? { date: s.date, endDate: s.endDate } : { date: s.date })),
  };
}

export interface LoadResult {
  data: AppData;
  /** Set when there was saved data that couldn't be read */
  unreadable?: {
    text: string;
    error: string;
    /** The key the text was copied to, or null if it couldn't be copied (e.g. storage is full) */
    savedAs: string | null;
  };
}

/**
 * Load from storage, falling back to defaults if missing or unreadable. Unreadable data is
 * copied to its own key first, because the app saves over the main key straight away.
 */
export function loadApp(storage: Pick<Storage, "getItem" | "setItem">, now = new Date()): LoadResult {
  const text = storage.getItem(STORAGE_KEY);
  if (!text) return { data: defaultAppData() };

  let error: string;
  try {
    const parsed = parseImport(text);
    if (parsed.kind === "app") return { data: parsed.data };
    error = "it holds a single calendar, not a full backup";
  } catch (err) {
    error = (err as Error).message;
  }
  console.error("Saved data could not be read:", error);

  let savedAs: string | null = RECOVERY_PREFIX + now.toISOString();
  try {
    storage.setItem(savedAs, text);
  } catch (err) {
    console.error("Unreadable data could not be copied aside", err);
    savedAs = null;
  }
  return { data: defaultAppData(), unreadable: { text, error, savedAs } };
}

export interface RecoveredData {
  /** null when it is only held in memory */
  key: string | null;
  text: string;
  /** When it was set aside, as an ISO timestamp */
  when: string;
}

/** Unreadable data that earlier loads set aside, oldest first */
export function listRecovered(storage: Pick<Storage, "length" | "key" | "getItem">): RecoveredData[] {
  const out: RecoveredData[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(RECOVERY_PREFIX)) continue;
    const text = storage.getItem(key);
    if (text !== null) out.push({ key, text, when: key.slice(RECOVERY_PREFIX.length) });
  }
  return out.sort((a, b) => a.when.localeCompare(b.when));
}

export function saveApp(storage: Pick<Storage, "setItem">, data: AppData): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function copyCalendar(c: Calendar, title?: string): Calendar {
  return {
    ...structuredClone(c),
    id: newId(),
    title: title ?? `${c.title} (copy)`,
  };
}

export function downloadText(filename: string, text: string, type = "application/json"): void {
  downloadBlob(filename, new Blob([text], { type }));
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function readFileText(file: File): Promise<string> {
  return file.text();
}
