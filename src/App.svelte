<script lang="ts">
  import { href, router } from "./lib/router.svelte";
  import { store } from "./lib/store.svelte";
  import CalendarList from "./views/CalendarList.svelte";
  import CalendarView from "./views/CalendarView.svelte";
  import CalendarEditor from "./views/CalendarEditor.svelte";
  import CopyCalendar from "./views/CopyCalendar.svelte";
  import CustomRange from "./views/CustomRange.svelte";
  import Presets from "./views/Presets.svelte";

  let fileInput: HTMLInputElement;
  let message = $state<{ text: string; error: boolean } | null>(null);
  let messageTimer: ReturnType<typeof setTimeout> | undefined;

  function flash(text: string, error = false) {
    message = { text, error };
    clearTimeout(messageTimer);
    messageTimer = setTimeout(() => (message = null), error ? 10_000 : 4_000);
  }

  async function onImport(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const result = store.importText(text, () =>
        confirm("Replace ALL current calendars and presets with the contents of this backup?"),
      );
      flash(result);
    } catch (err) {
      flash(`Import failed: ${(err as Error).message}`, true);
    }
  }

  const route = $derived(router.route);
  const calendar = $derived("id" in route ? store.calendar(route.id) : undefined);
</script>

<header class="noprint">
  <div class="inner">
    <a class="brand" href={href({ name: "list" })}>Calendar Generator</a>
    <nav>
      <a href={href({ name: "list" })} class:active={route.name !== "presets"}>Calendars</a>
      <a href={href({ name: "presets" })} class:active={route.name === "presets"}>Colors &amp; layouts</a>
    </nav>
    <div class="spacer"></div>
    {#if store.unexported}
      <span class="badge" title="Your data is saved in this browser, but hasn't been exported to a backup file since it last changed">
        Changes not backed up
      </span>
    {/if}
    <button onclick={() => store.exportAll()}>Export backup</button>
    <button onclick={() => fileInput.click()}>Import…</button>
    <input bind:this={fileInput} type="file" accept=".json,application/json" hidden onchange={onImport} />
  </div>
</header>

{#if message}
  <div class="flash noprint" class:error={message.error} role="status">
    {message.text}
    <button class="icon" onclick={() => (message = null)} aria-label="Dismiss">✕</button>
  </div>
{/if}

{#if store.saveError}
  <div class="flash error noprint" role="alert">
    <div>
      <strong>Your latest changes couldn't be saved in this browser</strong>
      <span class="detail">({store.saveError})</span>. Use <strong>Export backup</strong> now so they aren't lost.
    </div>
  </div>
{/if}

{#each store.recovered as r}
  <div class="flash error recovered noprint" role="alert">
    <div>
      {#if r.key}
        <strong>Saved data from {new Date(r.when).toLocaleString()} couldn't be read.</strong>
        A copy is kept in this browser.
      {:else}
        <strong>Saved data couldn't be read, and there wasn't room to keep a copy.</strong>
        Nothing will be saved until you download or discard it.
      {/if}
      {#if store.loadError}<span class="detail">({store.loadError})</span>{/if}
      Download it and try <strong>Import…</strong>, or keep it to send for help.
    </div>
    <span class="row">
      <button onclick={() => store.downloadRecovered(r)}>Download</button>
      <button
        class="danger"
        onclick={() => confirm("Delete this copy of the unreadable data? Download it first if you might need it.") && store.discardRecovered(r)}
        >Discard</button
      >
    </span>
  </div>
{/each}

<main>
  {#if route.name === "list"}
    <CalendarList />
  {:else if route.name === "presets"}
    <Presets />
  {:else if !calendar}
    <h1>Calendar not found</h1>
    <p><a href={href({ name: "list" })}>Back to calendars</a></p>
  {:else if route.name === "view"}
    <CalendarView {calendar} />
  {:else if route.name === "edit"}
    <CalendarEditor {calendar} />
  {:else if route.name === "custom"}
    <CustomRange {calendar} />
  {:else if route.name === "copy"}
    <CopyCalendar {calendar} />
  {/if}
</main>

<footer class="noprint">
  Calendar Generator {__APP_VERSION__ === "dev" ? "(development build)" : `v${__APP_VERSION__}`} ·
  <a href="https://github.com/rectory-school/calendar-generator">Source and downloads</a>
</footer>

<style>
  footer {
    max-width: 1100px;
    margin: 2rem auto 1.5rem;
    padding: 0 1.25rem;
    color: var(--muted);
    font-size: 0.8rem;
  }

  header {
    border-bottom: 1px solid var(--border);
    background: var(--bg-subtle);
  }

  .inner {
    max-width: 1100px;
    margin: 0 auto;
    padding: 0.6rem 1.25rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .brand {
    font-weight: 700;
    color: var(--fg);
    text-decoration: none;
  }

  nav {
    display: flex;
    gap: 0.9rem;
  }

  nav a {
    color: var(--muted);
    text-decoration: none;
    font-size: 0.95rem;
  }

  nav a.active {
    color: var(--fg);
    font-weight: 600;
  }

  .spacer {
    flex: 1;
  }

  .badge {
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 0.8rem;
    padding: 0.2rem 0.5rem;
    border-radius: 999px;
  }

  .flash {
    max-width: 1100px;
    margin: 0.75rem auto 0;
    padding: 0.5rem 0.75rem;
    border-radius: 6px;
    background: #e6f4ea;
    color: #1e4620;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
  }

  .flash.error {
    background: #fde8e8;
    color: var(--danger);
  }

  .detail {
    font-size: 0.85rem;
  }
</style>
