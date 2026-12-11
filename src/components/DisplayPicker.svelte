<script lang="ts">
  import { store } from "../lib/store.svelte";
  import type { DisplayPref } from "../lib/types";

  let { pref }: { pref: DisplayPref } = $props();
</script>

<span class="row picker">
  <select bind:value={pref.colorSetId} aria-label="Color set">
    {#each store.data.colorSets as cs (cs.id)}
      <option value={cs.id}>{cs.name}</option>
    {/each}
  </select>
  <select bind:value={pref.layoutId} aria-label="Layout">
    {#each store.data.layouts as layout (layout.id)}
      <option value={layout.id}>{layout.name}</option>
    {/each}
  </select>
</span>

<style>
  .picker {
    gap: 0.35rem;
  }
</style>
