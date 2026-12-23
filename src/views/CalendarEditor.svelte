<script lang="ts">
  import { addDays, isIsoDate, WEEKDAY_NAMES, weekday } from "../lib/dates";
  import { moveItem } from "../lib/reorder";
  import { href } from "../lib/router.svelte";
  import type { Calendar } from "../lib/types";
  import { hasErrors, validateCalendar } from "../lib/validation";

  let { calendar }: { calendar: Calendar } = $props();

  const errors = $derived(validateCalendar($state.snapshot(calendar) as Calendar));
  const invalid = $derived(hasErrors(errors));

  let quickRotation = $state("");

  // --- Rotation ---------------------------------------------------------

  function nextLetter(): string {
    const used = new Set(calendar.rotation);
    for (let code = 65; code <= 90; code++) {
      const ch = String.fromCharCode(code);
      if (!used.has(ch)) return ch;
    }
    return "";
  }

  /** Index of the chip being dragged; it moves live as it passes over other chips */
  let dragIndex = $state<number | null>(null);

  function onDragStart(e: DragEvent, i: number) {
    dragIndex = i;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", calendar.rotation[i]);
      const chip = (e.currentTarget as HTMLElement).closest(".letter-chip");
      if (chip) e.dataTransfer.setDragImage(chip, 12, 16);
    }
  }

  function onDragOver(e: DragEvent, i: number) {
    if (dragIndex === null) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
    if (i !== dragIndex) {
      moveItem(calendar.rotation, dragIndex, i);
      dragIndex = i;
    }
  }

  /** Keyboard alternative to dragging: Alt+Left / Alt+Right in a letter box */
  function onLetterKey(e: KeyboardEvent, i: number) {
    if (!e.altKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const to = i + (e.key === "ArrowLeft" ? -1 : 1);
    if (to < 0 || to >= calendar.rotation.length) return;
    moveItem(calendar.rotation, i, to);
    const input = e.currentTarget as HTMLElement;
    requestAnimationFrame(() =>
      input.closest(".rotation")?.querySelectorAll<HTMLInputElement>("input.letter")[to]?.focus(),
    );
  }

  /** Resets using a removed letter are kept; validation flags them so nothing is silently lost */
  function removeLetter(i: number) {
    calendar.rotation.splice(i, 1);
  }

  function applyQuickRotation() {
    const letters = [...quickRotation.replace(/[\s,]+/g, "")];
    if (letters.length) calendar.rotation = letters;
    quickRotation = "";
  }

  // --- Date rows ----------------------------------------------------------

  /**
   * Sort a table's rows by date once focus leaves the table. Sorting while a row is being edited
   * would move its data under the cursor: browsers update a date box on each typed part, and the
   * rows aren't keyed, so the next keystroke would land in a different row.
   */
  function sortOnLeave<T extends { date: string }>(e: FocusEvent, rows: T[]) {
    const next = e.relatedTarget;
    if (next instanceof Node && (e.currentTarget as HTMLElement).contains(next)) return;
    rows.sort((a, b) => a.date.localeCompare(b.date));
  }

  /** A sensible default date for a new row: the first enabled weekday after the last row */
  function nextDate(rows: { date: string }[]): string {
    const last = rows.length ? rows[rows.length - 1].date : "";
    let d = isIsoDate(last) ? addDays(last, 1) : calendar.startDate;
    if (!isIsoDate(d)) return "";
    for (let i = 0; i < 7 && !calendar.weekdays[weekday(d)]; i++) d = addDays(d, 1);
    return d;
  }

  function addSkip() {
    calendar.skips.push({ date: nextDate(calendar.skips) });
  }

  function addReset() {
    calendar.resets.push({ date: nextDate(calendar.resets), letter: calendar.rotation[0] ?? "" });
  }

  function addLabel() {
    calendar.labels.push({ date: nextDate(calendar.labels), label: "" });
  }

  function setSkipEnd(i: number, value: string) {
    if (value) calendar.skips[i].endDate = value;
    else delete calendar.skips[i].endDate;
  }
</script>

<div class="row heading">
  <div>
    <h1>Edit calendar</h1>
    <p class="muted">Your calendar is stored in this page's address. Bookmark it or copy the link to keep it, and again after later changes.</p>
  </div>
  <a class="button primary" href={href("view", calendar)}>Done — view calendar</a>
</div>

{#if invalid}
  <p class="notice">Some entries need attention — see the messages below.</p>
{/if}

<section class="card stack">
  <label class="field">
    <span>Title</span>
    <input type="text" bind:value={calendar.title} placeholder="2026-2027" />
  </label>
  {#if errors.title.length}<ul class="errors">{#each errors.title as e}<li>{e}</li>{/each}</ul>{/if}

  <div class="row">
    <label class="field">
      <span>First day</span>
      <input type="date" bind:value={calendar.startDate} />
    </label>
    <label class="field">
      <span>Last day</span>
      <input type="date" bind:value={calendar.endDate} />
    </label>
  </div>
  {#if errors.dates.length}<ul class="errors">{#each errors.dates as e}<li>{e}</li>{/each}</ul>{/if}

  <div class="field">
    <span>Days of the week with classes</span>
    <div class="row weekdays">
      {#each WEEKDAY_NAMES as name, i}
        <label><input type="checkbox" bind:checked={calendar.weekdays[i]} /> {name}</label>
      {/each}
    </div>
  </div>
  {#if errors.weekdays.length}<ul class="errors">{#each errors.weekdays as e}<li>{e}</li>{/each}</ul>{/if}
</section>

<h2>Day rotation</h2>
<section class="card">
  <p class="muted help">
    The days cycle in this order; drag a day by its handle to reorder (or press Alt+←/→ in its box). Days out of
    rotation don't advance it.
  </p>
  <div class="row rotation" role="list">
    {#each calendar.rotation as _, i}
      <span
        class="letter-chip"
        class:dragging={dragIndex === i}
        role="listitem"
        ondragover={(e) => onDragOver(e, i)}
        ondrop={(e) => e.preventDefault()}
      >
        <span
          class="handle"
          draggable="true"
          role="button"
          tabindex="-1"
          aria-label="Drag to reorder"
          title="Drag to reorder"
          ondragstart={(e) => onDragStart(e, i)}
          ondragend={() => (dragIndex = null)}>⠿</span
        >
        <input
          class="letter"
          type="text"
          maxlength="1"
          bind:value={calendar.rotation[i]}
          onkeydown={(e) => onLetterKey(e, i)}
          aria-label="Rotation day {i + 1}"
        />
        <button class="icon danger" onclick={() => removeLetter(i)} aria-label="Remove">✕</button>
      </span>
    {/each}
    <button onclick={() => calendar.rotation.push(nextLetter())}>+ Add day</button>
  </div>
  <div class="row quick">
    <input type="text" bind:value={quickRotation} placeholder="e.g. ABCDEF" aria-label="Set whole rotation" />
    <button onclick={applyQuickRotation} disabled={!quickRotation.trim()}>Set whole rotation</button>
  </div>
  {#if errors.rotation.length}<ul class="errors">{#each errors.rotation as e}<li>{e}</li>{/each}</ul>{/if}
</section>

<h2>Days out of rotation</h2>
<section class="card">
  <p class="muted help">Holidays and breaks. Add an end date for a range; both ends are included.</p>
  {#if calendar.skips.length}
    <table class="data">
      <thead><tr><th>Date</th><th>Through (optional)</th><th></th></tr></thead>
      <tbody onfocusout={(e) => sortOnLeave(e, calendar.skips)}>
        {#each calendar.skips as skip, i}
          <tr>
            <td><input type="date" bind:value={skip.date} /></td>
            <td>
              <input type="date" value={skip.endDate ?? ""} onchange={(e) => setSkipEnd(i, e.currentTarget.value)} />
              {#if errors.skips[i]?.length}<ul class="errors">{#each errors.skips[i] as e}<li>{e}</li>{/each}</ul>{/if}
            </td>
            <td class="end"><button class="icon danger" onclick={() => calendar.skips.splice(i, 1)} aria-label="Remove">✕</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
  <button onclick={addSkip}>+ Add day(s) out</button>
</section>

<h2>Rotation resets</h2>
<section class="card">
  <p class="muted help">Force the rotation to a given day on a date, e.g. restart at “A” after winter break.</p>
  {#if calendar.resets.length}
    <table class="data">
      <thead><tr><th>Date</th><th>Resets to</th><th></th></tr></thead>
      <tbody onfocusout={(e) => sortOnLeave(e, calendar.resets)}>
        {#each calendar.resets as reset, i}
          <tr>
            <td><input type="date" bind:value={reset.date} /></td>
            <td>
              <select bind:value={reset.letter}>
                {#if !calendar.rotation.includes(reset.letter)}
                  <option value={reset.letter}>{reset.letter || "—"}</option>
                {/if}
                {#each calendar.rotation as letter}
                  <option value={letter}>{letter}</option>
                {/each}
              </select>
              {#if errors.resets[i]?.length}<ul class="errors">{#each errors.resets[i] as e}<li>{e}</li>{/each}</ul>{/if}
            </td>
            <td class="end"><button class="icon danger" onclick={() => calendar.resets.splice(i, 1)} aria-label="Remove">✕</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
  <button onclick={addReset} disabled={!calendar.rotation.length}>+ Add reset</button>
</section>

<h2>Labels</h2>
<section class="card">
  <p class="muted help">Short text printed in a day's box, e.g. “No school” or “Exams”. 64 characters max.</p>
  {#if calendar.labels.length}
    <table class="data">
      <thead><tr><th>Date</th><th>Label</th><th></th></tr></thead>
      <tbody onfocusout={(e) => sortOnLeave(e, calendar.labels)}>
        {#each calendar.labels as label, i}
          <tr>
            <td><input type="date" bind:value={label.date} /></td>
            <td class="wide">
              <input type="text" maxlength="64" bind:value={label.label} />
              {#if errors.labels[i]?.length}<ul class="errors">{#each errors.labels[i] as e}<li>{e}</li>{/each}</ul>{/if}
            </td>
            <td class="end"><button class="icon danger" onclick={() => calendar.labels.splice(i, 1)} aria-label="Remove">✕</button></td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
  <button onclick={addLabel}>+ Add label</button>
</section>

<style>
  .heading {
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 1rem;
  }

  .heading p {
    margin: 0;
  }

  h2 {
    margin-top: 1.5rem;
  }

  .help {
    margin: 0 0 0.75rem;
    font-size: 0.9rem;
  }

  .weekdays {
    gap: 1rem;
  }

  .rotation {
    gap: 0.5rem;
  }

  .letter-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.15rem;
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.2rem;
    background: var(--bg-subtle);
  }

  .letter-chip.dragging {
    opacity: 0.4;
    border-style: dashed;
  }

  .handle {
    cursor: grab;
    color: var(--muted);
    padding: 0 0.15rem 0 0.25rem;
    font-size: 1.1rem;
    user-select: none;
  }

  .handle:active {
    cursor: grabbing;
  }

  .letter-chip button {
    border: 0;
    background: transparent;
  }

  input.letter {
    width: 2.4rem;
    text-align: center;
    font-size: 1.1rem;
    font-weight: 600;
  }

  .quick {
    margin-top: 0.75rem;
  }

  .quick input {
    width: 10rem;
  }

  table.data {
    margin-bottom: 0.75rem;
  }

  td.wide {
    width: 60%;
  }

  td.wide input {
    width: 100%;
  }

  td.end {
    text-align: right;
    width: 1%;
  }
</style>
