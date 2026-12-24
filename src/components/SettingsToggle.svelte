<script lang="ts">
  import type { Calendar } from "../lib/types";

  let { calendar }: { calendar: Calendar } = $props();
</script>

<label>
  <input type="checkbox" bind:checked={() => !calendar.hideSettingsPage, (on) => (calendar.hideSettingsPage = !on)} />
  Include the settings page
</label>
