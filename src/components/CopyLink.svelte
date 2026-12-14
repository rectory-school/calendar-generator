<script lang="ts">
  import { href } from "../lib/router.svelte";
  import type { Calendar } from "../lib/types";

  /** A downloaded file's own address is no use to anyone else */
  const ONLINE = "https://rectory-school.github.io/calendar-generator/";

  let { calendar }: { calendar: Calendar } = $props();

  let copied = $state(false);
  /** Shown to copy by hand if the browser won't allow it */
  let manual = $state<string | null>(null);

  async function copy() {
    const base = location.protocol === "file:" ? ONLINE : location.href.split("#")[0];
    const link = base + href("view", calendar);
    try {
      await navigator.clipboard.writeText(link);
      manual = null;
      copied = true;
      setTimeout(() => (copied = false), 3000);
    } catch {
      manual = link;
    }
  }
</script>

<button onclick={copy}>{copied ? "Link copied" : "Copy link"}</button>
{#if manual}
  <input type="text" readonly value={manual} aria-label="Link to this calendar" onfocus={(e) => e.currentTarget.select()} />
{/if}
