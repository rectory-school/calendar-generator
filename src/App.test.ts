// @vitest-environment jsdom
import { flushSync, mount, unmount } from "svelte";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

async function render() {
  const { default: App } = await import("./App.svelte");
  const target = document.createElement("div");
  document.body.appendChild(target);
  const app = mount(App, { target });
  flushSync();
  return { target, app };
}

async function go(hash: string) {
  location.hash = hash;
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
    localStorage.clear();
    location.hash = "";
    ctx = await render();
  });

  afterEach(() => {
    unmount(ctx.app);
    ctx.target.remove();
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
    expect(names).toContain("Rectory Colors");
    expect(names).toContain("A4 Portrait (Embedded)");

    await go("#/");
    expect(target.querySelectorAll("tbody tr").length).toBe(1);
    expect(target.textContent).toContain("Changes not backed up");
  });
});
