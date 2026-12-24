<script lang="ts">
  import { include } from "../lib/layouts.svelte";
</script>

<label><input type="checkbox" bind:checked={include.settings} /> Include the settings page</label>
