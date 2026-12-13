<script lang="ts">
  import { makeShifter, shiftTitleYears, type ShiftMode } from "../lib/copyYear";
  import { displayDate, isIsoDate, weekday } from "../lib/dates";
  import { href, router } from "../lib/router.svelte";
  import { store } from "../lib/store.svelte";
  import type { Calendar } from "../lib/types";

  let { calendar }: { calendar: Calendar } = $props();

  let years = $state(1);
  let mode = $state<ShiftMode>("weekday");
  /** The title typed by the user; until then it follows the years, e.g. "2027-2028" */
  let typedTitle = $state<string | null>(null);

  const validYears = $derived(Number.isInteger(years) && years >= 1 && years <= 10);
  const defaultTitle = $derived.by(() => {
    const shifted = shiftTitleYears(calendar.title, validYears ? years : 1);
    return shifted === calendar.title ? `${calendar.title} (copy)` : shifted;
  });
  const title = $derived(typedTitle ?? defaultTitle);

  const shift = $derived(makeShifter($state.snapshot(calendar) as Calendar, validYears ? years : 1, mode));

  type Row = { what: string; from: string; to: string; weekdayChanged: boolean };

  const rows = $derived.by(() => {
    const out: Row[] = [];
    const add = (what: string, date: string) => {
      const to = shift(date);
      out.push({ what, from: date, to, weekdayChanged: isIsoDate(date) && isIsoDate(to) && weekday(date) !== weekday(to) });
    };
    add("First day", calendar.startDate);
    add("Last day", calendar.endDate);
    for (const s of calendar.skips) {
      add(s.endDate ? "Days out (start)" : "Day out", s.date);
      if (s.endDate) add("Days out (end)", s.endDate);
    }
    for (const r of calendar.resets) add(`Reset to ${r.letter}`, r.date);
    for (const l of calendar.labels) add(`Label “${l.label}”`, l.date);
    return out.filter((r) => r.from);
  });

  function create() {
    if (!validYears) return;
    const copy = store.copyCalendarToYear(calendar.id, years, mode, title);
    if (copy) router.go({ name: "edit", id: copy.id });
  }
</script>

<p><a href={href({ name: "list" })}>← Calendars</a></p>
<h1>Copy to a new year</h1>
<p class="muted">
  Makes a new calendar from <strong>{calendar.title || "(untitled)"}</strong> with every date moved to a later year:
  first and last days, days out, resets and labels. The rotation and days of the week are kept. The original isn't
  changed.
</p>

<section class="card stack">
  <div class="row">
    <label class="field">
      <span>Years later</span>
      <input type="number" min="1" max="10" step="1" bind:value={years} class="years" />
    </label>
    <label class="field grow">
      <span>New title</span>
      <input type="text" value={title} oninput={(e) => (typedTitle = e.currentTarget.value)} />
    </label>
  </div>

  {#if !validYears}
    <ul class="errors"><li>Years later must be a whole number from 1 to 10</li></ul>
  {/if}

  <fieldset class="stack">
    <legend>Move dates</legend>
    <label class="choice">
      <input type="radio" name="mode" value="weekday" bind:group={mode} />
      <span>
        <strong>Keep the day of the week</strong> (recommended) — moves by whole weeks, so a Monday stays a Monday.
        Right for the first day, Thanksgiving, long weekends and most breaks. Holidays on a fixed date, like
        Christmas, land a day or two early: check them.
      </span>
    </label>
    <label class="choice">
      <input type="radio" name="mode" value="date" bind:group={mode} />
      <span>
        <strong>Keep the date</strong> — the same month and day, so Dec 25 stays Dec 25. Days of the week change, so
        check holidays tied to a weekday and dates that now fall on a weekend.
      </span>
    </label>
  </fieldset>

  <div class="row">
    <button class="primary" onclick={create} disabled={!validYears}>Create copy and edit</button>
    <a class="button" href={href({ name: "list" })}>Cancel</a>
  </div>
</section>

<h2>What moves</h2>
<table class="data">
  <thead>
    <tr>
      <th></th>
      <th>{calendar.title || "Now"}</th>
      <th>{title || "New"}</th>
    </tr>
  </thead>
  <tbody>
    {#each rows as r}
      <tr>
        <td>{r.what}</td>
        <td>{displayDate(r.from)}</td>
        <td class:changed={r.weekdayChanged}>{displayDate(r.to)}</td>
      </tr>
    {/each}
  </tbody>
</table>

<style>
  .grow {
    flex: 1;
    min-width: 16rem;
  }

  .years {
    width: 6rem;
  }

  fieldset {
    border: none;
    padding: 0;
    margin: 0;
  }

  legend {
    font-size: 0.85rem;
    color: var(--muted);
    padding: 0;
    margin-bottom: 0.4rem;
  }

  .choice {
    display: flex;
    gap: 0.5rem;
    align-items: flex-start;
    margin-top: 0.4rem;
  }

  .choice input {
    margin-top: 0.25rem;
  }

  h2 {
    margin-top: 1.5rem;
  }

  .changed {
    color: var(--warn-fg);
    background: var(--warn-bg);
  }
</style>
