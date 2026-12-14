<script lang="ts">
  import { LAYOUTS, picked } from "../lib/layouts.svelte";

  let { use }: { use: keyof typeof picked } = $props();
</script>

<select bind:value={picked[use]} aria-label="Layout">
  {#each LAYOUTS as layout (layout.id)}
    <option value={layout.id}>{layout.name}</option>
  {/each}
</select>
