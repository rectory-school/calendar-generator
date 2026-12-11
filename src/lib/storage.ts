/** Serialization, import/export and persistence (pure functions; the reactive store wraps these) */

import { defaultAppData } from "./presets";
import { newId, type AppData, type Calendar } from "./types";
import { assertAppData, assertCalendar, ImportError } from "./validation";

export const STORAGE_KEY = "calendar-generator";
export const EXPORTED_KEY = "calendar-generator:last-exported";

export interface CalendarExport {
  kind: "calendar";
  version: 1;
  calendar: Calendar;
}

export type ParsedImport =
  | { kind: "app"; data: AppData }
  | { kind: "calendar"; calendar: Calendar };

/** Older files would be upgraded here; there is only version 1 so far */
function migrate(raw: unknown): unknown {
  return raw;
}

export function serializeApp(data: AppData): string {
  return JSON.stringify(data, null, 2);
}

export function serializeCalendar(calendar: Calendar): string {
  const out: CalendarExport = { kind: "calendar", version: 1, calendar };
  return JSON.stringify(out, null, 2);
}

/** Parse an imported file: either a full backup or a single calendar */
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

/** Load from storage, falling back to defaults if missing or unreadable */
export function loadApp(storage: Pick<Storage, "getItem">): AppData {
  const text = storage.getItem(STORAGE_KEY);
  if (!text) return defaultAppData();
  try {
    const parsed = parseImport(text);
    if (parsed.kind === "app") return parsed.data;
  } catch (err) {
    console.error("Saved data could not be read; starting fresh", err);
  }
  return defaultAppData();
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
