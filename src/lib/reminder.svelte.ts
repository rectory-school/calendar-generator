import { encodeCalendar } from "./link";
import type { Calendar } from "./types";

/*
 * A calendar only needs keeping if it was changed here: one opened from a link or bookmark is kept
 * already. What has been seen is remembered for the tab's session, so that a reload of an edited
 * calendar still counts as changed. The address alone can't tell the two apart.
 */

const STORAGE_KEY = "unsaved-calendars";

/** A short stand-in for the calendar, leaving out settings that aren't worth a reminder */
function fingerprint(calendar: Calendar): string {
  let hash = 0x811c9dc5;
  for (const ch of encodeCalendar({ ...calendar, hideSettingsPage: false })) {
    hash = Math.imul(hash ^ ch.charCodeAt(0), 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function stored(): Record<string, boolean> {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Whether each calendar seen still needs keeping */
const unsaved = $state(stored());

function record(key: string, value: boolean) {
  unsaved[key] = value;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(unsaved));
  } catch {
    // Storage is blocked or full: a reload forgets, and nothing else changes
  }
}

export function isUnsaved(calendar: Calendar): boolean {
  return unsaved[fingerprint(calendar)] === true;
}

/** For a calendar that arrived by its address. One already seen stays as it was. */
export function opened(calendar: Calendar) {
  const key = fingerprint(calendar);
  if (!(key in unsaved)) record(key, false);
}

/** For a calendar changed here. Undoing back to one already seen restores how that one was. */
export function edited(calendar: Calendar) {
  const key = fingerprint(calendar);
  if (!(key in unsaved)) record(key, true);
}

/** For a calendar whose link the user now has */
export function saved(calendar: Calendar) {
  record(fingerprint(calendar), false);
}

/** Whether to remind the user to keep the calendar, set after a PDF download without its link */
export const reminder = $state({ show: false });

/** " (⌘D)" or " (Ctrl+D)"; blank on phones and tablets, which have no shortcut */
export function bookmarkShortcut(): string {
  const agent = navigator.userAgent;
  // iPadOS says it's a Mac, but has a touch screen
  if (/Android|iPhone|iPad/.test(agent) || navigator.maxTouchPoints > 1 && /Mac/.test(agent)) return "";
  return /Mac/.test(agent) ? " (⌘D)" : " (Ctrl+D)";
}
