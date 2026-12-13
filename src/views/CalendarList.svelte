<script lang="ts">
  import { displayDate } from "../lib/dates";
  import { href, router } from "../lib/router.svelte";
  import { store } from "../lib/store.svelte";

  function create() {
    const cal = store.newCalendar();
    router.go({ name: "edit", id: cal.id });
  }

  function duplicate(id: string) {
    const copy = store.duplicateCalendar(id);
    if (copy) router.go({ name: "edit", id: copy.id });
  }

  function remove(id: string, title: string) {
    if (confirm(`Delete "${title}"? This can't be undone (unless you have an exported backup).`)) {
      store.deleteCalendar(id);
    }
  }
</script>

<div class="row heading">
  <h1>Calendars</h1>
  <button class="primary" onclick={create}>New calendar</button>
</div>

{#if store.data.calendars.length === 0}
  <div class="card empty">
    <p>No calendars yet.</p>
    <p class="muted">
      Create a new calendar, or use <strong>Import…</strong> to load a backup file from last year.
    </p>
  </div>
{:else}
  <table class="data">
    <thead>
      <tr>
        <th>Title</th>
        <th>Dates</th>
        <th>Rotation</th>
        <th></th>
      </tr>
    </thead>
    <tbody>
      {#each store.data.calendars as cal (cal.id)}
        <tr>
          <td><a href={href({ name: "view", id: cal.id })}><strong>{cal.title || "(untitled)"}</strong></a></td>
          <td>{displayDate(cal.startDate)} – {displayDate(cal.endDate)}</td>
          <td>{cal.rotation.join(" ") || "—"}</td>
          <td class="row actions">
            <a class="button" href={href({ name: "edit", id: cal.id })}>Edit</a>
            <a class="button" href={href({ name: "copy", id: cal.id })} title="Copy with every date moved to a new school year">Copy to new year…</a>
            <button onclick={() => duplicate(cal.id)} title="Exact copy, with the same dates">Duplicate</button>
            <button onclick={() => store.exportCalendar(cal.id)}>Export</button>
            <button class="danger" onclick={() => remove(cal.id, cal.title)}>Delete</button>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
{/if}

<p class="muted note">
  Everything is saved in this browser only. Use <strong>Export backup</strong> to keep a copy you can re-import
  next year or on another computer.
</p>

<style>
  .heading {
    justify-content: space-between;
    margin-bottom: 1rem;
  }

  .actions {
    justify-content: flex-end;
    gap: 0.35rem;
  }

  .empty p {
    margin: 0.25rem 0;
  }

  .note {
    margin-top: 2rem;
    font-size: 0.9rem;
  }
</style>
