<script lang="ts">
  import PdfActions from "../components/PdfActions.svelte";
  import { singleGridPdf } from "../lib/pdf/documents";
  import { parseImport } from "../lib/storage";
  import { INCH, MM } from "../lib/presets";
  import { store } from "../lib/store.svelte";
  import { newId, STANDARD_FONTS, type Calendar, type ColorSet, type LayoutPreset } from "../lib/types";

  const COLOR_FIELDS: { key: keyof ColorSet; label: string; help: string }[] = [
    { key: "title", label: "Title", help: "e.g. “January 2027”" },
    { key: "line", label: "Lines & header background", help: "Frame, grid lines and header band" },
    { key: "innerGrid", label: "Cell background", help: "Inside each day's box (and header dividers)" },
    { key: "headerText", label: "Header text", help: "Monday, Tuesday, …" },
    { key: "date", label: "Day number", help: "1, 2, 3 … 31" },
    { key: "letter", label: "Rotation letter", help: "A, B, C …" },
    { key: "label", label: "Label", help: "e.g. “No school”" },
  ];

  const UNITS = { in: INCH, mm: MM, pt: 1 } as const;
  type Unit = keyof typeof UNITS;
  let unit = $state<Unit>("in");

  const toUnit = (pt: number) => Math.round((pt / UNITS[unit]) * 1000) / 1000;
  const fromUnit = (v: number) => v * UNITS[unit];

  /** Ignore a blank or out-of-range entry instead of saving it, and show the current value again */
  function setSize(input: HTMLInputElement, l: LayoutPreset, key: "width" | "height" | "margins" | "lineWidth") {
    const inUnits = key !== "lineWidth";
    const v = input.valueAsNumber;
    const ok = Number.isFinite(v) && (key === "width" || key === "height" ? v > 0 : v >= 0);
    if (ok) l[key] = inUnits ? fromUnit(v) : v;
    else input.value = String(inUnits ? toUnit(l[key]) : l[key]);
  }

  let colorFileInput: HTMLInputElement;
  let importMessage = $state<{ text: string; error: boolean } | null>(null);

  /** Only color set files here: a full backup would replace everything, so it goes through the header's Import… */
  async function importColorSets(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    try {
      const parsed = parseImport(await file.text());
      if (parsed.kind !== "colorSets") {
        importMessage = { text: "That isn't a color set file. Use Import… at the top for backups and calendars.", error: true };
        return;
      }
      importMessage = { text: store.addColorSets(parsed.colorSets), error: false };
    } catch (err) {
      importMessage = { text: `Import failed: ${(err as Error).message}`, error: true };
    }
  }

  function duplicateColorSet(cs: ColorSet) {
    const copy = { ...$state.snapshot(cs), id: newId(), name: `${cs.name} (copy)` } as ColorSet;
    store.data.colorSets.push(copy);
  }

  function deleteColorSet(cs: ColorSet) {
    if (store.data.colorSets.length <= 1) return;
    if (!confirm(`Delete color set "${cs.name}"?`)) return;
    store.data.colorSets = store.data.colorSets.filter((c) => c.id !== cs.id);
    for (const pref of Object.values(store.data.prefs)) {
      if (pref.colorSetId === cs.id) pref.colorSetId = store.data.colorSets[0].id;
    }
  }

  function duplicateLayout(l: LayoutPreset) {
    const copy = { ...$state.snapshot(l), id: newId(), name: `${l.name} (copy)` } as LayoutPreset;
    store.data.layouts.push(copy);
  }

  function deleteLayout(l: LayoutPreset) {
    if (store.data.layouts.length <= 1) return;
    if (!confirm(`Delete layout "${l.name}"?`)) return;
    store.data.layouts = store.data.layouts.filter((x) => x.id !== l.id);
    for (const pref of Object.values(store.data.prefs)) {
      if (pref.layoutId === l.id) pref.layoutId = store.data.layouts[0].id;
    }
  }

  function restoreDefaults() {
    if (confirm("Replace all color sets and layouts with the built-in defaults? Calendars are not affected.")) {
      store.restoreDefaultPresets();
    }
  }

  /** A small sample month for previewing presets */
  const sample: Calendar = {
    id: "sample",
    title: "Sample",
    startDate: "2027-01-01",
    endDate: "2027-01-31",
    weekdays: [true, true, true, true, true, false, false],
    rotation: ["A", "B", "C", "D", "E", "F"],
    skips: [{ date: "2027-01-18" }],
    resets: [{ date: "2027-01-04", letter: "A" }],
    labels: [{ date: "2027-01-18", label: "No school" }],
  };

  const previewLayout = $derived(store.layout(store.data.prefs.monthly.layoutId));
</script>

<div class="row heading">
  <h1>Colors &amp; layouts</h1>
  <button onclick={restoreDefaults}>Restore defaults</button>
</div>

<div class="row heading">
  <h2>Color sets</h2>
  <button onclick={() => colorFileInput.click()}>Import color sets…</button>
  <input bind:this={colorFileInput} type="file" accept=".json,application/json" hidden onchange={importColorSets} />
</div>
{#if importMessage}
  <p class={importMessage.error ? "errors" : "muted"} role="status">{importMessage.text}</p>
{/if}
<div class="grid">
  {#each store.data.colorSets as cs (cs.id)}
    <section class="card">
      <div class="row top">
        <input class="name" type="text" bind:value={cs.name} aria-label="Color set name" />
      </div>
      <div class="colors">
        {#each COLOR_FIELDS as f}
          <label class="color" title={f.help}>
            <input type="color" bind:value={cs[f.key] as string} />
            <span>{f.label}</span>
          </label>
        {/each}
      </div>
      <label class="check">
        <input type="checkbox" bind:checked={cs.divideHeader} /> Divider lines between header days
      </label>
      <div class="row actions">
        <PdfActions label="sample" run={() => singleGridPdf(sample, sample.startDate, sample.endDate, "January 2027", $state.snapshot(cs) as ColorSet, previewLayout)} />
        <button onclick={() => duplicateColorSet(cs)}>Duplicate</button>
        <button onclick={() => store.exportColorSet(cs.id)}>Export</button>
        <button class="danger" onclick={() => deleteColorSet(cs)} disabled={store.data.colorSets.length <= 1}>Delete</button>
      </div>
    </section>
  {/each}
</div>

<div class="row heading layouts-heading">
  <h2>Layouts</h2>
  <label class="row">
    Units
    <select bind:value={unit}>
      <option value="in">inches</option>
      <option value="mm">millimeters</option>
      <option value="pt">points</option>
    </select>
  </label>
</div>
<p class="muted help">
  “Print” layouts leave a margin for printers; “Embedded” layouts fill the page edge to edge. Line width is in points.
</p>

<div class="grid">
  {#each store.data.layouts as l (l.id)}
    <section class="card">
      <input class="name" type="text" bind:value={l.name} aria-label="Layout name" />
      <div class="dims">
        <label class="field">
          <span>Width</span>
          <input type="number" min="0" step="any" value={toUnit(l.width)} onchange={(e) => setSize(e.currentTarget, l, "width")} />
        </label>
        <label class="field">
          <span>Height</span>
          <input type="number" min="0" step="any" value={toUnit(l.height)} onchange={(e) => setSize(e.currentTarget, l, "height")} />
        </label>
        <label class="field">
          <span>Margins</span>
          <input type="number" min="0" step="any" value={toUnit(l.margins)} onchange={(e) => setSize(e.currentTarget, l, "margins")} />
        </label>
        <label class="field">
          <span>Line width (pt)</span>
          <input type="number" min="0" step="0.25" value={l.lineWidth} onchange={(e) => setSize(e.currentTarget, l, "lineWidth")} />
        </label>
      </div>
      <div class="dims">
        {#each [["titleFont", "Title font"], ["headerFont", "Header font"], ["letterFont", "Letter & label font"], ["dateFont", "Day number font"]] as const as [key, label]}
          <label class="field">
            <span>{label}</span>
            <select bind:value={l[key]}>
              {#each STANDARD_FONTS as font}
                <option value={font}>{font}</option>
              {/each}
            </select>
          </label>
        {/each}
      </div>
      <div class="row actions">
        <PdfActions
          label="sample"
          run={() => singleGridPdf(sample, sample.startDate, sample.endDate, "January 2027", store.colorSet(store.data.prefs.monthly.colorSetId), $state.snapshot(l) as LayoutPreset)}
        />
        <button onclick={() => duplicateLayout(l)}>Duplicate</button>
        <button class="danger" onclick={() => deleteLayout(l)} disabled={store.data.layouts.length <= 1}>Delete</button>
      </div>
    </section>
  {/each}
</div>

<style>
  .heading {
    justify-content: space-between;
  }

  .layouts-heading {
    margin-top: 2rem;
  }

  .layouts-heading h2 {
    margin: 0;
  }

  .help {
    font-size: 0.9rem;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
    gap: 1rem;
  }

  input.name {
    width: 100%;
    font-weight: 600;
  }

  .colors {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem 0.75rem;
    margin: 0.75rem 0;
  }

  .color {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .check {
    display: block;
    margin-bottom: 0.75rem;
  }

  .dims {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem 0.75rem;
    margin: 0.75rem 0;
  }

  .dims input,
  .dims select {
    width: 100%;
  }

  .actions {
    gap: 0.35rem;
  }

  .top {
    margin-bottom: 0;
  }
</style>
