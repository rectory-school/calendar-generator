<script lang="ts">
  import { bookmarkShortcut, isUnsaved, reminder } from "../lib/reminder.svelte";
  import type { Calendar } from "../lib/types";
  import CopyLink from "./CopyLink.svelte";

  let { calendar }: { calendar: Calendar } = $props();
</script>

<div class="toast noprint" role="status">
  {#if reminder.show && isUnsaved(calendar)}
    <div class="notice box">
      <span><strong>Done? Bookmark this page{bookmarkShortcut()} before you close it</strong>, or copy the link.</span>
      <CopyLink {calendar} />
      <button onclick={() => (reminder.show = false)}>Dismiss</button>
    </div>
  {/if}
</div>

<style>
  .toast {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 1rem;
    display: flex;
    justify-content: center;
    padding: 0 1rem;
    pointer-events: none;
    /* Above the PDF preview, which has its own download button */
    z-index: 110;
  }

  .box {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
    pointer-events: auto;
  }
</style>
