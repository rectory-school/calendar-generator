# Calendar Generator

Builds the school-year day-rotation calendar (A/B/C… days) and prints it as PDFs.
It's a single HTML file with no server, database or login. It replaces the `calendar_generator`
Django app in `rectory-apps`.

## Using it

1. `npm install && npm run build`
2. Open `dist/index.html` directly in a browser (double-click it). You can copy that one file anywhere.
3. **New calendar** → set the dates, days of the week, rotation, days out (holidays and breaks), resets and labels.
4. **Done — view calendar** → download the monthly PDFs, the one-page PDF, or a single month. **Custom range…** makes a single grid
   for any date span.
5. **Colors & layouts** edits the color sets and page layouts used for PDFs.

### Your data

Everything is saved in the browser's local storage, and only in that browser. **Use "Export backup"** when you're done
for the year. Next year, open the app, **Import…** the backup, **Duplicate** last year's calendar and edit it.
The header shows "Changes not backed up" until you export.

- A full backup file replaces everything on import (you're asked first).
- A single calendar exported from the list is added alongside your existing calendars.

## Development

```sh
npm run dev     # local dev server
npm test        # unit tests, PDF smoke tests, UI smoke test
npm run check   # svelte-check / TypeScript
npm run build   # → dist/index.html (everything inlined)
```

| Path | What |
|---|---|
| `src/lib/rotation.ts` | Day rotation: skips, resets, enabled weekdays (from `models.py`) |
| `src/lib/grid.ts` | Month/range grid layout (from `grids.py`) |
| `src/lib/pdf/` | PDF drawing with pdf-lib (from `pdf.py`, `views.py`) |
| `src/lib/presets.ts` | Built-in color sets and layouts |
| `src/lib/storage.ts`, `store.svelte.ts` | localStorage, import/export |
| `src/views/` | Screens |

PDFs use the standard PDF fonts (Helvetica, Times, Courier), so no font files are bundled.
Characters outside those fonts' Latin-1 range are printed as `?`.

### Changes from the Django version

- Helvetica Neue was replaced with Helvetica, and "Light" with regular.
- Grids now handle weekday sets that aren't contiguous (e.g. Mon/Wed/Fri).
- PDFs no longer crash for a calendar with no rotation or a single-date grid.
- Letter sizes are measured with the letter font (the Django version used the date font).
- One-page PDFs keep the layout's fonts. The Django version reset them to the defaults.
- The "favorites" are replaced by a color set and layout picker that remembers your last choice.
