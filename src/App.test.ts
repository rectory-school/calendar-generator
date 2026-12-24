// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Svelte is loaded with the app, so both come from the same fresh module graph
let svelte: typeof import("svelte");
const flushSync = () => svelte.flushSync();

/** Loads the app fresh, as opening the current address would */
async function render() {
  vi.resetModules();
  svelte = await import("svelte");
  const { default: App } = await import("./App.svelte");
  const target = document.createElement("div");
  document.body.appendChild(target);
  const app = svelte.mount(App, { target });
  flushSync();
  return { target, app };
}

async function go(hash: string) {
  // replaceState queues no hashchange of its own, so only this one runs
  history.replaceState(null, "", hash);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  flushSync();
}

function link(target: HTMLElement, text: string): string {
  const a = [...target.querySelectorAll("a")].find((el) => el.textContent?.trim() === text);
  if (!a) throw new Error(`No link "${text}"`);
  return a.getAttribute("href")!;
}

function button(target: HTMLElement, text: string): HTMLButtonElement {
  const b = [...target.querySelectorAll("button")].find((el) => el.textContent?.trim() === text);
  if (!b) throw new Error(`No button "${text}"`);
  return b;
}

function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new Event("input"));
  flushSync();
}

describe("App (smoke)", () => {
  let ctx: Awaited<ReturnType<typeof render>>;

  async function close() {
    await svelte.unmount(ctx.app);
    ctx.target.remove();
    // Send any address write still waiting now, so it can't land in the next test
    window.dispatchEvent(new Event("pagehide"));
  }

  beforeEach(async () => {
    window.scrollTo = () => {};
    history.replaceState(null, "", "#/");
    ctx = await render();
  });

  afterEach(close);

  const title = () => ctx.target.querySelector<HTMLInputElement>('input[type="text"]')!;

  it("edits and views a calendar held in the address", async () => {
    const { target } = ctx;
    expect(target.textContent).toContain("Edit calendar");
    expect(location.hash).toBe("#/"); // untouched until something changes

    button(target, "+ Add label").click();
    flushSync();
    type(target.querySelector<HTMLInputElement>('input[maxlength="64"]')!, "First day");

    await go(link(target, "Done — view calendar"));
    expect(target.querySelectorAll(".calendar table").length).toBeGreaterThan(8);
    expect(target.textContent).toContain("First day");
    expect(target.textContent).toContain("Download all months");

    await go(link(target, "Custom range…"));
    expect(target.textContent).toContain("Custom range");
    expect(target.querySelector(".calendar table")).not.toBeNull();
  });

  it("reminds you to keep the calendar, again after a download", async () => {
    const { target } = ctx;
    await go(link(target, "Done — view calendar"));
    expect(target.textContent).toContain("This calendar isn't saved anywhere");
    expect(target.textContent).not.toContain("before you close it");

    const create = URL.createObjectURL;
    URL.createObjectURL = () => "blob:test";
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    try {
      button(target, "Download all months").click();
      await vi.waitFor(() => expect(target.textContent).toContain("before you close it"));
    } finally {
      click.mockRestore();
      URL.createObjectURL = create;
    }

    button(target, "Dismiss").click();
    flushSync();
    expect(target.textContent).not.toContain("before you close it");
  });

  it("downloads the settings alone without a reminder", async () => {
    const { target } = ctx;
    await go(link(target, "Done — view calendar"));

    const create = URL.createObjectURL;
    URL.createObjectURL = () => "blob:test";
    const names: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    try {
      button(target, "Download all months").click();
      await vi.waitFor(() => expect(target.textContent).toContain("before you close it"));
      // Saving the settings also clears a reminder already showing
      button(target, "Download settings").click();
      await vi.waitFor(() => expect(names).toHaveLength(2));
      flushSync();
      expect(names[1]).toMatch(/ - Settings\.pdf$/);
      expect(target.textContent).not.toContain("before you close it");
    } finally {
      click.mockRestore();
      URL.createObjectURL = create;
    }
  });

  it("keeps the settings page choice in the address, and on to a new calendar", async () => {
    await go(link(ctx.target, "Done — view calendar"));
    const box = () => ctx.target.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    expect(box().checked).toBe(true);

    box().click();
    flushSync();
    window.dispatchEvent(new Event("pagehide"));
    expect(location.hash).toContain("settingspage=0&z=1");

    await close();
    ctx = await render();
    expect(box().checked).toBe(false);
    expect(link(ctx.target, "New calendar")).toContain("settingspage=0");

    box().click();
    flushSync();
    window.dispatchEvent(new Event("pagehide"));
    expect(location.hash).not.toContain("settingspage");
  });

  it("writes edits to the address, so a reload keeps them", async () => {
    const entries = history.length;
    type(title(), "Kept");
    window.dispatchEvent(new Event("pagehide"));
    expect(location.hash).toContain("title=Kept");
    expect(history.length).toBe(entries);

    await close();
    ctx = await render();
    expect(title().value).toBe("Kept");
    expect(document.title).toBe("Kept - Calendar Generator");
  });

  it("batches address writes", () => {
    vi.useFakeTimers();
    try {
      type(title(), "Later");
      expect(location.hash).toBe("#/");
      vi.advanceTimersByTime(1000);
      expect(location.hash).toContain("title=Later");
    } finally {
      vi.useRealTimers();
    }
  });

  it("says when a link can't be read, and leaves it in the address", async () => {
    await go("#/view?v=1&title=Cut");
    window.dispatchEvent(new Event("pagehide"));
    expect(ctx.target.textContent).toContain("This link couldn't be read");
    expect(location.hash).toBe("#/view?v=1&title=Cut");

    await go(link(ctx.target, "New calendar"));
    expect(ctx.target.textContent).toContain("Edit calendar");
  });

  it("starts a new calendar for the next year, with the same rotation", async () => {
    type(title(), "Old");
    type(ctx.target.querySelector<HTMLInputElement>('[aria-label="Set whole rotation"]')!, "XYZ");
    button(ctx.target, "Set whole rotation").click();
    flushSync();

    await go(link(ctx.target, "New calendar"));
    const year = new Date().getFullYear() + 1;
    expect(title().value).toBe(`${year}-${year + 1}`);
    const letters = [...ctx.target.querySelectorAll<HTMLInputElement>("input.letter")];
    expect(letters.map((i) => i.value)).toEqual(["X", "Y", "Z"]);
  });

  it("sorts date rows only once focus leaves the table", () => {
    const { target } = ctx;
    button(target, "+ Add day(s) out").click();
    button(target, "+ Add day(s) out").click();
    flushSync();

    const tbody = target.querySelector("table.data tbody")!;
    const starts = () => [...tbody.querySelectorAll<HTMLInputElement>("tr td:first-child input")];
    const [first, second] = starts();
    const secondDate = second.value;

    // Typing a later date into the first row: it stays put while focus is in the table
    type(first, "2027-05-03");
    first.dispatchEvent(new Event("change"));
    first.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: second }));
    flushSync();
    expect(starts().map((i) => i.value)).toEqual(["2027-05-03", secondDate]);

    // Leaving the table sorts it
    second.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: null }));
    flushSync();
    expect(starts().map((i) => i.value)).toEqual([secondDate, "2027-05-03"]);
  });
});
