# Calendar Generator

Builds the school-year day-rotation calendar (A/B/C… days) and prints it as PDFs.
It's a single HTML file with no server, database or login. It replaces the `calendar_generator`
Django app in [`rectory-apps`](https://github.com/rectory-school/rectory-apps).

## Using it

1. `npm install && npm run build`
2. Open `dist/index.html` directly in a browser (double-click it). You can copy that one file anywhere; it needs
   nothing else to run. Your calendars don't travel with it (see below).
3. **New calendar** → set the dates, days of the week, rotation, days out (holidays and breaks), resets and labels.
4. **Done — view calendar** → download the monthly PDFs, the one-page PDF, or a single month. **Custom range…** makes a single grid
   for any date span.
5. **Colors & layouts** edits the color sets and page layouts used for PDFs. **Export** saves a color set to a file,
   and **Import color sets…** adds color sets from one.

### Your data

Everything is saved in the browser's local storage, and only in that browser. Moving or copying the HTML file doesn't
take your calendars with it, and depending on the browser, a copy in another folder may start empty. **Use "Export backup"** when you're done
for the year. Next year, open the app, **Import…** the backup, **Duplicate** last year's calendar and edit it.
The header shows "Changes not backed up" until you export.

- A full backup file replaces everything on import (you're asked first).
- A single calendar exported from the list is added alongside your existing calendars.
- A color set file is added alongside your existing color sets.
- If saved data can't be read (for example, it was saved by a newer version of the app), the app starts empty but
  keeps the data aside and shows a banner to download it.

## Development

Needs Node 22.12+ or 24+; CI uses the version in `.nvmrc`.

```sh
npm install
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

## Contributing

Issues and pull requests are welcome. Please run `npm run check` and `npm test` before opening a pull request;
CI runs both, plus the build, on every pull request.

## License

[MIT](LICENSE) © 2026 Adam Peacock and The Rectory School
