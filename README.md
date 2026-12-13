# Calendar Generator

Builds the school-year day-rotation calendar (A/B/C… days) and prints it as PDFs.
It's a single HTML file with no server, database or login. It replaces the `calendar_generator`
Django app in [`rectory-apps`](https://github.com/rectory-school/rectory-apps).

## Using it

Use it online at **<https://rectory-school.github.io/calendar-generator/>**, or download
[`calendar-generator.html`](https://github.com/rectory-school/calendar-generator/releases/latest/download/calendar-generator.html)
from the latest release and open it in a browser (double-click it). That one file needs nothing else to run and can
be copied anywhere, but your calendars don't travel with it (see below).

1. **New calendar** → set the dates, days of the week, rotation, days out (holidays and breaks), resets and labels.
2. **Done — view calendar** → download the monthly PDFs, the one-page PDF, or a single month. **Custom range…** makes a single grid
   for any date span.
3. **Copy to new year…** (in the calendar list) makes next year's calendar from this one, e.g. 2026-2027 → 2027-2028:
   the title's years and every date move ahead. By default dates move by whole weeks so each keeps its day of the
   week; you can keep the same month and day instead. A preview shows every date before and after.
4. **Colors & layouts** edits the color sets and page layouts used for PDFs. **Export** saves a color set to a file,
   and **Import color sets…** adds color sets from one.

### Your data

Everything is saved in the browser's local storage, and only in that browser. Moving or copying the HTML file doesn't
take your calendars with it, and depending on the browser, a copy in another folder may start empty. The online
version and a downloaded file keep separate data. **Use "Export backup"** when you're done
for the year. Next year, open the app, **Import…** the backup, use **Copy to new year…** on last year's calendar and edit it.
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

### Pull requests and releases

- Every pull request runs **CI**: type check, tests and build. The built `index.html` is attached to the run.
- Every merge to `main` runs **Release**: the same checks, then a GitHub release with `calendar-generator.html`
  attached, and the same file published to GitHub Pages. The footer shows the version.
- Versions go up by one patch per merge (1.0.0, 1.0.1, …). For a minor or major release, raise `version` in
  `package.json` in the pull request; the next release uses it.

| Path | What |
|---|---|
| `src/lib/rotation.ts` | Day rotation: skips, resets, enabled weekdays (from `models.py`) |
| `src/lib/copyYear.ts` | Copying a calendar to a later year |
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
