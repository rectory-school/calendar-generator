/**
 * Minimal hash router so the app works from file://. The hash holds both the screen and the
 * calendar: #/edit?v=1&... See link.ts.
 */

import { untrack } from "svelte";
import { decodeCalendar, encodeCalendar, newCalendar } from "./link";
import { edited, opened } from "./reminder.svelte";
import type { Calendar } from "./types";

export type Screen = "edit" | "view" | "custom";

export function href(screen: Screen, calendar: Calendar): string {
  return `#/${screen}?${encodeCalendar(calendar)}`;
}

/** A downloaded file's own address is no use to anyone else */
const ONLINE = "https://rectory-school.github.io/calendar-generator/";

/** The full address of a calendar, to use outside this page */
export function shareLink(calendar: Calendar): string {
  const base = location.protocol === "file:" ? ONLINE : location.href.split("#")[0];
  return base + href("view", calendar);
}

interface Page {
  screen: Screen;
  /** null when the link couldn't be read */
  calendar: Calendar | null;
  error: string | null;
}

function parse(hash: string): Page {
  const mark = hash.indexOf("?");
  // A bare address starts a new calendar
  if (mark < 0) return { screen: "edit", calendar: newCalendar(), error: null };

  const path = hash.slice(0, mark);
  const screen = path === "#/view" ? "view" : path === "#/custom" ? "custom" : "edit";
  try {
    return { screen, calendar: decodeCalendar(hash.slice(mark + 1)), error: null };
  } catch (err) {
    return { screen, calendar: null, error: (err as Error).message };
  }
}

/** Browsers limit how often the address can be replaced, so edits are batched */
const WRITE_DELAY_MS = 300;

class Router {
  page = $state<Page>(parse(location.hash));
  /** Counts navigations, so screens can start over */
  visit = $state(0);

  constructor() {
    window.addEventListener("hashchange", () => {
      this.page = parse(location.hash);
      this.visit++;
      window.scrollTo(0, 0);
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending: string | null = null;
    const flush = () => {
      clearTimeout(timer);
      if (pending === null) return;
      history.replaceState(null, "", pending);
      pending = null;
    };

    // Keep the address up to date with edits, without adding history entries
    $effect.root(() => {
      let loaded = this.page.calendar && encodeCalendar(this.page.calendar);
      let visit = -1;
      $effect(() => {
        const { screen, calendar } = this.page;
        if (!calendar) return;
        const query = encodeCalendar(calendar);
        // Leave a freshly opened address alone until something changes
        if (visit !== this.visit) {
          visit = this.visit;
          loaded = query;
          untrack(() => opened(calendar));
        }
        if (query === loaded) return;
        loaded = null;
        untrack(() => edited(calendar));
        pending = `#/${screen}?${query}`;
        clearTimeout(timer);
        timer = setTimeout(flush, WRITE_DELAY_MS);
      });
    });

    // Write at once when a link is followed or the page is left. (Too late for a reload, which has
    // already chosen its address: an edit made in the last moment before one is lost.)
    window.addEventListener("click", flush, { capture: true });
    window.addEventListener("pagehide", flush);
  }
}

export const router = new Router();
