<script lang="ts">
  import DisplayPicker from "../components/DisplayPicker.svelte";
  import MonthGrid from "../components/MonthGrid.svelte";
  import PdfActions from "../components/PdfActions.svelte";
  import { displayDate, today } from "../lib/dates";
  import { calendarMonthGrids } from "../lib/months";
  import { allMonthsPdf, onePagePdf, singleGridPdf } from "../lib/pdf/documents";
  import { getDateLetterMap } from "../lib/rotation";
  import { href } from "../lib/router.svelte";
  import { store } from "../lib/store.svelte";
  import type { Calendar } from "../lib/types";
  import { hasErrors, validateCalendar } from "../lib/validation";

  let { calendar }: { calendar: Calendar } = $props();

  const prefs = $derived(store.data.prefs);

  const snapshot = $derived($state.snapshot(calendar) as Calendar);
  const months = $derived(calendarMonthGrids(snapshot));
  const letterMap = $derived(getDateLetterMap(snapshot));
  const schoolDays = $derived([...letterMap.values()].filter((l) => l !== null).length);
  const todayLetter = $derived(letterMap.get(today()));
  const invalid = $derived(hasErrors(validateCalendar(snapshot)));

  const sortedSkips = $derived([...calendar.skips].sort((a, b) => a.date.localeCompare(b.date)));
  const sortedResets = $derived([...calendar.resets].sort((a, b) => a.date.localeCompare(b.date)));

  const monthly = () => [store.colorSet(prefs.monthly.colorSetId), store.layout(prefs.monthly.layoutId)] as const;
  const onePage = () => [store.colorSet(prefs.onePage.colorSetId), store.layout(prefs.onePage.layoutId)] as const;
</script>

<div class="row heading">
  <div>
    <h1>{calendar.title}</h1>
    <p class="muted">
      {displayDate(calendar.startDate)} to {displayDate(calendar.endDate)} · {schoolDays} rotation days
    </p>
  </div>
  <div class="row noprint">
    <a class="button" href={href({ name: "edit", id: calendar.id })}>Edit calendar</a>
    <a class="button" href={href({ name: "custom", id: calendar.id })}>Custom range…</a>
  </div>
</div>

{#if invalid}
  <p class="notice noprint">
    This calendar has problems that may make it wrong. <a href={href({ name: "edit", id: calendar.id })}>Review them</a>.
  </p>
{/if}

<section class="card noprint pdfs">
  <div class="pdf-row">
    <div>
      <strong>Monthly calendars</strong>
      <div class="muted small">One month per page. Also used by each month's PDF button below.</div>
    </div>
    <DisplayPicker pref={prefs.monthly} />
    <PdfActions label="all months" run={() => allMonthsPdf(snapshot, ...monthly())} />
  </div>
  <div class="pdf-row">
    <div>
      <strong>One-page calendar</strong>
      <div class="muted small">Every month on a single page, two columns.</div>
    </div>
    <DisplayPicker pref={prefs.onePage} />
    <PdfActions label="one page" run={() => onePagePdf(snapshot, ...onePage())} />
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
          run={() => singleGridPdf(snapshot, month.start, month.end, month.grid.title, ...monthly())}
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

  .pdfs {
    margin-top: 1.25rem;
    display: grid;
    gap: 0.9rem;
  }

  .pdf-row {
    display: grid;
    grid-template-columns: minmax(200px, 1fr) auto auto;
    gap: 0.75rem;
    align-items: center;
  }

  @media (max-width: 860px) {
    .pdf-row {
      grid-template-columns: 1fr;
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
