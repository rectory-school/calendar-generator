<script lang="ts">
  import type { PdfResult } from "../lib/pdf/documents";
  import { downloadBlob } from "../lib/download";
  import { reminder, saved } from "../lib/reminder.svelte";
  import type { Calendar } from "../lib/types";

  let {
    label = "PDF",
    run,
    disabled = false,
    saves,
  }: {
    label?: string;
    run: () => Promise<PdfResult>;
    disabled?: boolean;
    /** The calendar whose link the PDF holds, if it does: downloading it keeps that calendar */
    saves?: Calendar;
  } = $props();

  function downloaded() {
    if (saves) saved(saves);
    reminder.show = !saves;
  }

  let busy = $state(false);
  let error = $state<string | null>(null);
  let preview = $state<{ url: string; filename: string } | null>(null);

  async function generate(): Promise<PdfResult | null> {
    busy = true;
    error = null;
    try {
      return await run();
    } catch (err) {
      error = (err as Error).message;
      return null;
    } finally {
      busy = false;
    }
  }

  function toBlob(result: PdfResult): Blob {
    return new Blob([result.bytes as Uint8Array<ArrayBuffer>], { type: "application/pdf" });
  }

  async function download() {
    const result = await generate();
    if (!result) return;
    downloadBlob(result.filename, toBlob(result));
    downloaded();
  }

  async function openPreview() {
    const result = await generate();
    if (!result) return;
    closePreview();
    preview = { url: URL.createObjectURL(toBlob(result)), filename: result.filename };
  }

  function closePreview() {
    if (preview) URL.revokeObjectURL(preview.url);
    preview = null;
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape" && preview) closePreview();
  }
</script>

<svelte:window onkeydown={onKey} />

<span class="row actions">
  <button class="primary" onclick={download} disabled={busy || disabled}>
    {busy ? "Working…" : `Download ${label}`}
  </button>
  <button onclick={openPreview} disabled={busy || disabled}>Preview</button>
</span>
{#if error}
  <span class="errors">{error}</span>
{/if}

{#if preview}
  <div class="overlay" role="presentation" onclick={(e) => e.target === e.currentTarget && closePreview()}>
    <div class="modal" role="dialog" aria-label="PDF preview">
      <div class="bar">
        <strong>{preview.filename}</strong>
        <span class="row">
          <a class="button primary" href={preview.url} download={preview.filename} onclick={downloaded}>Download</a>
          <button onclick={closePreview}>Close</button>
        </span>
      </div>
      <iframe src={preview.url} title="PDF preview"></iframe>
    </div>
  </div>
{/if}

<style>
  .actions {
    gap: 0.35rem;
  }

  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.55);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
  }

  .modal {
    background: #fff;
    width: min(1100px, 94vw);
    height: 92vh;
    border-radius: 8px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--border);
    gap: 1rem;
  }

  iframe {
    flex: 1;
    border: 0;
    width: 100%;
  }
</style>
