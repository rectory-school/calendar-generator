// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Loads the app fresh, so its store reads localStorage again like a page reload */
// Svelte is loaded with the app, so both come from the same fresh module graph
let svelte: typeof import("svelte");
const flushSync = () => svelte.flushSync();
const unmount = (app: Record<string, unknown>) => svelte.unmount(app);

async function render() {
  vi.resetModules();
  svelte = await import("svelte");
  const { mount } = svelte;
  const { default: App } = await import("./App.svelte");
  const target = document.createElement("div");
  document.body.appendChild(target);
  const app = mount(App, { target });
  flushSync();
  return { target, app };
}

async function go(hash: string) {
  // replaceState queues no hashchange of its own, so only this one runs
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  flushSync();
}

function button(target: HTMLElement, text: string): HTMLButtonElement {
  const b = [...target.querySelectorAll("button, a")].find((el) => el.textContent?.trim() === text);
  if (!b) throw new Error(`No button "${text}"`);
  return b as HTMLButtonElement;
}

describe("App (smoke)", () => {
  let ctx: Awaited<ReturnType<typeof render>>;

  beforeEach(async () => {
    window.scrollTo = () => {};
    // Let navigations the previous test queued (link clicks, hash changes) land first, then reset
    await new Promise((r) => setTimeout(r, 0));
    history.replaceState(null, "", "#/");
    localStorage.clear();
    ctx = await render();
  });

  afterEach(() => {
    unmount(ctx.app);
    ctx.target.remove();
    // Send any save still waiting now, so it can't land in the next test's storage
    window.dispatchEvent(new Event("pagehide"));
  });

  it("creates, edits, views a calendar and shows presets", async () => {
    const { target } = ctx;
    expect(target.textContent).toContain("No calendars yet");

    button(target, "New calendar").click();
    flushSync();
    await go(location.hash); // router picks up hash set by router.go
    expect(target.textContent).toContain("Edit calendar");

    // Add a skip and a label via the editor
    button(target, "+ Add day(s) out").click();
    button(target, "+ Add label").click();
    flushSync();
    const labelInput = target.querySelector<HTMLInputElement>('input[maxlength="64"]')!;
    labelInput.value = "First day";
    labelInput.dispatchEvent(new Event("input"));
    flushSync();

    button(target, "Done — view calendar").click();
    await go(button(target, "Done — view calendar").getAttribute("href")!);
    expect(target.querySelectorAll(".calendar table").length).toBeGreaterThan(8);
    expect(target.textContent).toContain("First day");
    expect(target.textContent).toContain("Download all months");

    const id = location.hash.split("/")[2];
    await go(`#/calendar/${id}/custom`);
    expect(target.textContent).toContain("Custom range");
    expect(target.querySelector(".calendar table")).not.toBeNull();

    await go("#/presets");
    const names = [...target.querySelectorAll<HTMLInputElement>("input.name")].map((i) => i.value);
    expect(names).toContain("Black and White");
    expect(names).toContain("A4 Portrait (Embedded)");

    await go("#/");
    expect(target.querySelectorAll("tbody tr").length).toBe(1);
    expect(target.textContent).toContain("Changes not backed up");
  });

  it("keeps calendars when a field is cleared and the page is reloaded", async () => {
    vi.useFakeTimers();
    try {
      const { target } = ctx;
      button(target, "New calendar").click();
      flushSync();
      await go(location.hash);

      const start = target.querySelector<HTMLInputElement>('input[type="date"]')!;
      start.value = "";
      start.dispatchEvent(new Event("input"));
      flushSync();
      expect(target.textContent).toContain("Start and end dates are required");

      await go("#/");
      expect(target.textContent).toContain("no date");
      vi.advanceTimersByTime(1000); // autosave
    } finally {
      vi.useRealTimers();
    }

    unmount(ctx.app);
    ctx.target.remove();
    ctx = await render();
    expect(ctx.target.querySelectorAll("tbody tr").length).toBe(1);
    expect(ctx.target.textContent).not.toContain("couldn't be read");
  });

  it("sets unreadable saved data aside and offers it for download", async () => {
    unmount(ctx.app);
    ctx.target.remove();
    localStorage.setItem("calendar-generator", '{"version": 99}');
    ctx = await render();

    expect(ctx.target.textContent).toContain("couldn't be read");
    expect(ctx.target.textContent).toContain("unsupported version 99");
    const kept = Object.keys(localStorage).filter((k) => k.startsWith("calendar-generator:unreadable:"));
    expect(kept.map((k) => localStorage.getItem(k))).toEqual(['{"version": 99}']);
  });

  it("saves at once when the page is hidden, and reports a failed save", async () => {
    const { target } = ctx;
    button(target, "New calendar").click();
    flushSync();

    await go(location.hash);
    const title = target.querySelector<HTMLInputElement>('input[type="text"]')!;
    title.value = "Saved now";
    title.dispatchEvent(new Event("input"));
    flushSync();
    window.dispatchEvent(new Event("pagehide"));
    expect(localStorage.getItem("calendar-generator")).toContain("Saved now");

    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("The quota has been exceeded.", "QuotaExceededError");
    });
    try {
      title.value = "Too big";
      title.dispatchEvent(new Event("input"));
      flushSync();
      window.dispatchEvent(new Event("pagehide"));
      flushSync();
      expect(target.textContent).toContain("couldn't be saved in this browser");
    } finally {
      setItem.mockRestore();
    }

    title.value = "Fits again";
    title.dispatchEvent(new Event("input"));
    flushSync();
    window.dispatchEvent(new Event("pagehide"));
    flushSync();
    expect(target.textContent).not.toContain("couldn't be saved in this browser");
  });

  it("sorts date rows only once focus leaves the table", async () => {
    const { target } = ctx;
    button(target, "New calendar").click();
    flushSync();
    await go(location.hash);
    button(target, "+ Add day(s) out").click();
    button(target, "+ Add day(s) out").click();
    flushSync();

    const tbody = target.querySelector("table.data tbody")!;
    const starts = () => [...tbody.querySelectorAll<HTMLInputElement>("tr td:first-child input")];
    const [first, second] = starts();
    const secondDate = second.value;

    // Typing a later date into the first row: it stays put while focus is in the table
    first.value = "2027-05-03";
    first.dispatchEvent(new Event("input"));
    first.dispatchEvent(new Event("change"));
    first.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: second }));
    flushSync();
    expect(starts().map((i) => i.value)).toEqual(["2027-05-03", secondDate]);

    // Leaving the table sorts it
    second.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    flushSync();
    expect(starts().map((i) => i.value)).toEqual([secondDate, "2027-05-03"]);
  });

  it("copies a calendar to the next year", async () => {
    const { target } = ctx;
    button(target, "New calendar").click();
    flushSync();
    await go(location.hash);
    const year = new Date().getFullYear();
    const original = location.hash.split("/")[2];

    await go("#/");
    button(target, "Copy to new year…").click();
    await go(button(target, "Copy to new year…").getAttribute("href")!);
    expect(target.textContent).toContain("Copy to a new year");
    const title = target.querySelector<HTMLInputElement>('input[type="text"]')!;
    expect(title.value).toBe(`${year + 1}-${year + 2}`);

    button(target, "Create copy and edit").click();
    await go(location.hash);
    expect(target.textContent).toContain("Edit calendar");
    expect(location.hash).not.toContain(original);
    expect(target.querySelector<HTMLInputElement>('input[type="text"]')!.value).toBe(`${year + 1}-${year + 2}`);
    const start = target.querySelector<HTMLInputElement>('input[type="date"]')!.value;
    expect(start.startsWith(`${year + 1}-0`)).toBe(true);

    await go("#/");
    expect(target.querySelectorAll("tbody tr").length).toBe(2);
  });

  it("exports and imports color sets on the Colors & layouts page", async () => {
    const { target } = ctx;
    await go("#/presets");

    let exported: Blob | undefined;
    URL.createObjectURL = (blob: Blob) => ((exported = blob), "blob:test");
    URL.revokeObjectURL = () => {};
    const exportButtons = [...target.querySelectorAll("button")].filter((b) => b.textContent === "Export");
    expect(exportButtons).toHaveLength(1);
    exportButtons[0].click();
    const text = await exported!.text();
    expect(JSON.parse(text)).toMatchObject({ kind: "colorSets", colorSets: [{ name: "Black and White" }] });

    // Import the same file back: added as a second set, with its own id
    const input = [...target.querySelectorAll<HTMLInputElement>('input[type="file"]')].at(-1)!;
    Object.defineProperty(input, "files", { value: [new File([text], "colors.json")], configurable: true });
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await new Promise((r) => setTimeout(r, 0));
    flushSync();

    expect(target.textContent).toContain('Imported color set "Black and White"');
    const names = [...target.querySelectorAll<HTMLInputElement>("input.name")].map((i) => i.value);
    expect(names.filter((n) => n === "Black and White")).toHaveLength(2);
  });
});
