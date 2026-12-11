<script lang="ts">
  import { parts, today } from "../lib/dates";
  import type { CalendarGrid } from "../lib/types";

  let { grid, showTitle = true }: { grid: CalendarGrid; showTitle?: boolean } = $props();

  const todayDate = today();
</script>

<div class="calendar">
  {#if showTitle}
    <h3>{grid.title}</h3>
  {/if}

  <table>
    <thead>
      <tr>
        {#each grid.headers as header}
          <th scope="col">{header}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each grid.grid as week}
        <tr>
          {#each week as day}
            <td class:empty={!day} class:today={day?.date === todayDate} class:off={day && !day.letter}>
              {#if day}
                <span class="date">{parts(day.date).day}</span>
                {#if day.letter}
                  <span class="letter">{day.letter}</span>
                {/if}
                {#if day.label}
                  <span class="label">{day.label}</span>
                {/if}
              {/if}
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .calendar {
    break-inside: avoid;
  }

  h3 {
    margin: 0 0 0.4rem;
    font-size: 1.15rem;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }

  th {
    text-align: center;
    font-size: 0.85rem;
    padding: 0.3rem;
    background: #24292f;
    color: #fff;
    border: 1px solid #24292f;
  }

  td {
    border: 1px solid var(--border);
    height: 4.2rem;
    vertical-align: top;
    padding: 0.2rem 0.35rem;
    position: relative;
  }

  td.empty {
    background: var(--bg-subtle);
  }

  td.off {
    background: #fafbfc;
  }

  td.today {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }

  .date {
    position: absolute;
    top: 0.15rem;
    right: 0.35rem;
    font-size: 0.95rem;
    color: var(--muted);
  }

  .letter {
    display: block;
    font-size: 1.9rem;
    line-height: 1.1;
    margin-top: 0.4rem;
  }

  .label {
    display: block;
    font-size: 0.75rem;
    color: var(--muted);
    line-height: 1.15;
    margin-top: 0.15rem;
  }
</style>
