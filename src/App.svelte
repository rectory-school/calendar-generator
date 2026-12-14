<script lang="ts">
  import { href, router } from "./lib/router.svelte";
  import { newCalendar } from "./lib/link";
  import CalendarView from "./views/CalendarView.svelte";
  import CalendarEditor from "./views/CalendarEditor.svelte";
  import CustomRange from "./views/CustomRange.svelte";

  const page = $derived(router.page);

  // The rotation rarely changes from year to year, so a new calendar starts with the open one's
  const next = $derived({ ...newCalendar(), ...(page.calendar && { rotation: page.calendar.rotation }) });

  // Names the bookmark
  $effect(() => {
    const title = page.calendar?.title.trim();
    document.title = title ? `${title} - Calendar Generator` : "Calendar Generator";
  });
</script>

<header class="noprint">
  <div class="inner">
    <span class="brand">Calendar Generator</span>
    <div class="spacer"></div>
    <a class="button" href={href("edit", next)}>New calendar</a>
  </div>
</header>

<main>
  {#key router.visit}
    {#if !page.calendar}
      <h1>This link couldn't be read</h1>
      <p>{page.error}. Check that you have the whole link, or start a new calendar.</p>
    {:else if page.screen === "view"}
      <CalendarView calendar={page.calendar} />
    {:else if page.screen === "custom"}
      <CustomRange calendar={page.calendar} />
    {:else}
      <CalendarEditor calendar={page.calendar} />
    {/if}
  {/key}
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
  }

  .spacer {
    flex: 1;
  }
</style>
