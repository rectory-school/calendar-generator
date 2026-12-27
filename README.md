# Calendar Generator

Builds the school-year day-rotation calendar (A/B/C… days) and prints it as PDFs.
It's a single HTML file with no server, database or login. It replaces the `calendar_generator`
Django app in [`rectory-apps`](https://github.com/rectory-school/rectory-apps).

## Using it

Use it online at **<https://calendar.apps.rectoryschool.org/>**, or download
[`calendar-generator.html`](https://github.com/rectory-school/calendar-generator/releases/latest/download/calendar-generator.html)
from the latest release and open it in a browser (double-click it). That one file needs nothing else to run and can
be copied anywhere.

1. Set the dates, days of the week, rotation, days out (holidays and breaks), resets and labels.
2. **Done — view calendar** → download the monthly PDFs, the one-page PDF, or a single month. **Custom range…** makes a single grid
   for any date span.

### Keeping a calendar

No calendar is saved in the app or the browser. The whole calendar is in the page's address, so **bookmark it**, or use
**Copy link** to send it to someone. A link is a snapshot: after editing, bookmark or send the new one. After you change a calendar,
the app reminds you until you copy the link or download a PDF that holds it. Next year,
open last year's link and change the dates. **New calendar** starts the school
year after the open calendar's, keeping only its day rotation; the address with nothing after it starts from the defaults.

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

- Every pull request runs **CI**: type check, tests and build. The built `index.html` is attached to the run,
  and the pull request's **Deployments** section links to it as a preview (you need to be signed in to GitHub).
- Every merge to `main` runs **Release**: the same checks, then a GitHub release with `calendar-generator.html`
  attached, and the same file published to GitHub Pages. The footer shows the version.
- Versions go up by one patch per merge (1.0.0, 1.0.1, …). For a minor or major release, raise `version` in
  `package.json` in the pull request; the next release uses it.

| Path | What |
|---|---|
| `src/lib/rotation.ts` | Day rotation: skips, resets, enabled weekdays (from `models.py`) |
| `src/lib/grid.ts` | Month/range grid layout (from `grids.py`) |
| `src/lib/pdf/` | PDF drawing with pdf-lib (from `pdf.py`, `views.py`) |
| `src/lib/presets.ts` | Built-in colors and layouts |
| `src/lib/link.ts`, `router.svelte.ts` | The calendar in the address |
| `src/views/` | Screens |

Calendar PDFs end with a page of the calendar's settings (in two columns if one would run over) and a link that reopens it, unless **Include
the settings page** is unchecked, a choice kept in the address. **Download settings** makes that page on its own. The link is always the
PDF's subject, in the file's properties.

PDFs use the standard PDF fonts (Helvetica, Times, Courier), so no font files are bundled.
Characters outside those fonts' Latin-1 range are printed as `?`.

### Changes from the Django version

- Helvetica Neue was replaced with Helvetica, and "Light" with regular.
- Grids now handle weekday sets that aren't contiguous (e.g. Mon/Wed/Fri).
- PDFs no longer crash for a calendar with no rotation or a single-date grid.
- Letter sizes are measured with the letter font (the Django version used the date font).
- One-page PDFs keep the layout's fonts. The Django version reset them to the defaults.
- There is one color set, and the "favorites" are replaced by a layout picker.
- Calendars are kept in links instead of a database.

## Contributing

Issues and pull requests are welcome. Please run `npm run check` and `npm test` before opening a pull request;
CI runs both, plus the build, on every pull request.

## License

[MIT](LICENSE) © 2026 Adam Peacock and The Rectory School
