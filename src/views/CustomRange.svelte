<script lang="ts">
  import DisplayPicker from "../components/DisplayPicker.svelte";
  import MonthGrid from "../components/MonthGrid.svelte";
  import PdfActions from "../components/PdfActions.svelte";
  import { getGrid } from "../lib/grid";
  import { singleGridPdf } from "../lib/pdf/documents";
  import { getDateLetterMap, getLabelMap } from "../lib/rotation";
  import { href } from "../lib/router.svelte";
  import { store } from "../lib/store.svelte";
  import type { Calendar } from "../lib/types";
  import { validateCustomRange } from "../lib/validation";

  let { calendar }: { calendar: Calendar } = $props();

  // svelte-ignore state_referenced_locally
  let title = $state(calendar.title);
  // svelte-ignore state_referenced_locally
  let start = $state(calendar.startDate);
  // svelte-ignore state_referenced_locally
  let end = $state(calendar.endDate);

  const snapshot = $derived($state.snapshot(calendar) as Calendar);
  const errors = $derived(validateCustomRange(snapshot, title, start, end));
  const grid = $derived(
    errors.length
      ? null
      : getGrid({
          letterMap: getDateLetterMap(snapshot),
          labelMap: getLabelMap(snapshot),
          start,
          end,
          customTitle: title,
        }),
  );

  const prefs = $derived(store.data.prefs);
</script>

<p class="noprint"><a href={href({ name: "view", id: calendar.id })}>← {calendar.title}</a></p>
<h1>Custom range</h1>
<p class="muted">One grid covering any date range from this calendar, e.g. a single term or exam week.</p>

<section class="card stack noprint">
  <div class="row">
    <label class="field grow">
      <span>Title</span>
      <input type="text" bind:value={title} />
    </label>
    <label class="field">
      <span>From</span>
      <input type="date" bind:value={start} />
    </label>
    <label class="field">
      <span>To</span>
      <input type="date" bind:value={end} />
    </label>
  </div>

  {#if errors.length}
    <ul class="errors">{#each errors as e}<li>{e}</li>{/each}</ul>
  {/if}

  <div class="row">
    <DisplayPicker pref={prefs.monthly} />
    <PdfActions
      label="PDF"
      disabled={errors.length > 0}
      run={() => singleGridPdf(snapshot, start, end, title, store.colorSet(prefs.monthly.colorSetId), store.layout(prefs.monthly.layoutId))}
    />
  </div>
</section>

{#if grid}
  <div class="preview">
    <MonthGrid {grid} />
  </div>
{/if}

<style>
  .grow {
    flex: 1;
    min-width: 16rem;
  }

  .preview {
    margin-top: 1.5rem;
  }
</style>
