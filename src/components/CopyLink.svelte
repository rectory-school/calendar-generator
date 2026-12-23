<script lang="ts">
  import { shareLink } from "../lib/router.svelte";
  import type { Calendar } from "../lib/types";

  let { calendar }: { calendar: Calendar } = $props();

  let copied = $state(false);
  /** Shown to copy by hand if the browser won't allow it */
  let manual = $state<string | null>(null);

  async function copy() {
    const link = shareLink(calendar);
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
