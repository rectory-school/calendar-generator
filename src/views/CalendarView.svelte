<script lang="ts">
  import CopyLink from "../components/CopyLink.svelte";
  import LayoutPicker from "../components/LayoutPicker.svelte";
  import MonthGrid from "../components/MonthGrid.svelte";
  import PdfActions from "../components/PdfActions.svelte";
  import SettingsToggle from "../components/SettingsToggle.svelte";
  import { displayDate, today } from "../lib/dates";
  import { calendarMonthGrids } from "../lib/months";
  import { allMonthsPdf, onePagePdf, settingsPdf, singleGridPdf } from "../lib/pdf/documents";
  import { getDateLetterMap } from "../lib/rotation";
  import { href, shareLink } from "../lib/router.svelte";
  import { layout, picked } from "../lib/layouts.svelte";
  import { bookmarkShortcut, isUnsaved } from "../lib/reminder.svelte";
  import { defaultColorSets } from "../lib/presets";
  import type { Calendar } from "../lib/types";
  import { hasErrors, validateCalendar } from "../lib/validation";

  let { calendar }: { calendar: Calendar } = $props();

  const snapshot = $derived($state.snapshot(calendar) as Calendar);
  const months = $derived(calendarMonthGrids(snapshot));
  const letterMap = $derived(getDateLetterMap(snapshot));
  const schoolDays = $derived([...letterMap.values()].filter((l) => l !== null).length);
  const todayLetter = $derived(letterMap.get(today()));
  const invalid = $derived(hasErrors(validateCalendar(snapshot)));

  const sortedSkips = $derived([...calendar.skips].sort((a, b) => a.date.localeCompare(b.date)));
  const sortedResets = $derived([...calendar.resets].sort((a, b) => a.date.localeCompare(b.date)));

  const unsaved = $derived(isUnsaved(calendar));
  /** A calendar PDF keeps the calendar only if it has the settings page, with its link */
  const saves = $derived(calendar.hideSettingsPage ? undefined : calendar);

  const [colors] = defaultColorSets();
  const monthly = () => [colors, layout(picked.monthly)] as const;
  const onePage = () => [colors, layout(picked.onePage)] as const;
</script>

<div class="row heading">
  <div>
    <h1>{calendar.title}</h1>
    <p class="muted">
      {displayDate(calendar.startDate)} to {displayDate(calendar.endDate)} · {schoolDays} rotation days
    </p>
  </div>
  <div class="row noprint">
    {#if !unsaved}<CopyLink {calendar} />{/if}
    <a class="button" href={href("edit", calendar)}>Edit calendar</a>
    <a class="button" href={href("custom", calendar)}>Custom range…</a>
  </div>
</div>

{#if invalid}
  <p class="notice noprint">
    This calendar has problems that may make it wrong. <a href={href("edit", calendar)}>Review them</a>.
  </p>
{/if}

{#if unsaved}
  <div class="notice noprint row keep">
    <span>
      <strong>This calendar isn't saved anywhere.</strong> To change it later, bookmark this page{bookmarkShortcut()}
      or copy the link. After an edit, do it again: an old bookmark or link keeps the old version.
    </span>
    <CopyLink {calendar} />
  </div>
{/if}

<section class="card noprint pdfs">
  <div class="pdf-row">
    <div>
      <strong>Monthly calendars</strong>
      <div class="muted small">One month per page. Also used by each month's PDF button below.</div>
    </div>
    <LayoutPicker use="monthly" />
    <div class="pdf-actions">
      <PdfActions label="all months" {saves} run={() => allMonthsPdf(snapshot, ...monthly(), shareLink(snapshot))} />
    </div>
  </div>
  <div class="pdf-row">
    <div>
      <strong>One-page calendar</strong>
      <div class="muted small">Every month on a single page, two columns.</div>
    </div>
    <LayoutPicker use="onePage" />
    <div class="pdf-actions">
      <PdfActions label="one page" {saves} run={() => onePagePdf(snapshot, ...onePage(), shareLink(snapshot))} />
    </div>
  </div>
  <div class="pdf-row">
    <div>
      <strong>Settings only</strong>
      <div class="muted small">The settings and a link back here, to keep or send.</div>
    </div>
    <span></span>
    <div class="pdf-actions">
      <PdfActions label="settings" saves={calendar} run={() => settingsPdf(snapshot, layout(picked.onePage), shareLink(snapshot))} />
    </div>
  </div>
  <div class="options">
    <SettingsToggle {calendar} />
    <span class="muted small">Adds it to the end of each calendar PDF.</span>
  </div>
</section>

{#if todayLetter}
  <p class="today noprint">Today ({displayDate(today())}) is <strong>{todayLetter}</strong></p>
{/if}

<div class="summary">
  <div>
    <h2>Day rotation</h2>
    <p>{calendar.rotation.join(" • ") || "No rotation"}</p>
  </div>

  {#if sortedSkips.length}
    <div>
      <h2>Days out of rotation</h2>
      <ul>
        {#each sortedSkips as skip}
          <li>
            {displayDate(skip.date)}{#if skip.endDate}&nbsp;through {displayDate(skip.endDate)}{/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#if sortedResets.length}
    <div>
      <h2>Rotation resets</h2>
      <ul>
        {#each sortedResets as reset}
          <li>{displayDate(reset.date)} resets to “{reset.letter}”</li>
        {/each}
      </ul>
    </div>
  {/if}
</div>

{#each months as month (`${month.year}-${month.month}`)}
  <section class="month">
    <div class="row month-heading">
      <h2>{month.grid.title}</h2>
      <span class="noprint">
        <PdfActions
          label="PDF"
          {saves}
          run={() => singleGridPdf(snapshot, month.start, month.end, month.grid.title, ...monthly(), shareLink(snapshot))}
        />
      </span>
    </div>
    <MonthGrid grid={month.grid} showTitle={false} />
  </section>
{:else}
  <p class="muted">No days to show. Check the dates and days of the week.</p>
{/each}

<style>
  .heading {
    justify-content: space-between;
    align-items: flex-start;
  }

  .heading p {
    margin: 0;
  }

  .keep {
    margin-top: 1rem;
    justify-content: space-between;
  }

  .keep span {
    flex: 1;
    min-width: 16rem;
  }

  /* The rows share these columns, so the pickers and buttons line up */
  .pdfs {
    margin-top: 1.25rem;
    display: grid;
    grid-template-columns: minmax(200px, 1fr) auto auto;
    gap: 0.9rem 0.75rem;
    align-items: center;
  }

  .pdf-row {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: center;
  }

  .options {
    grid-column: 1 / -1;
  }

  /* The download buttons are as wide as the longest of the labels */
  .pdf-actions :global(.actions) {
    display: flex;
  }

  .pdf-actions :global(.actions .primary) {
    flex: 1;
  }

  @media (max-width: 860px) {
    .pdfs {
      grid-template-columns: 1fr;
    }

    .pdf-row {
      row-gap: 0.5rem;
      justify-items: start;
    }
  }

  .small {
    font-size: 0.85rem;
  }

  .today {
    margin-top: 1rem;
    font-size: 1.05rem;
  }

  .summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 0 2rem;
  }

  .summary ul {
    margin: 0;
    padding-left: 1.2rem;
  }

  .month {
    margin-top: 1.5rem;
  }

  .month-heading {
    justify-content: space-between;
    margin-bottom: 0.4rem;
  }

  .month-heading h2 {
    margin: 0;
  }
</style>
