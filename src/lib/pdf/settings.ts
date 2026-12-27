/**
 * The settings page: a link that reopens the calendar, and the settings it was made from, so that a
 * kept or emailed PDF is enough to get the calendar back
 */

import { PDFString, rgb, type PDFDocument, type PDFPage } from "pdf-lib";
import { displayDate, WEEKDAY_NAMES } from "../dates";
import type { Calendar, StandardFontName } from "../types";
import { DocumentFonts, safeText, stringWidth } from "./fonts";
import type { Layout } from "./layout";

const MARGIN = 54;
const GUTTER = 24;
const SIZE = 10;
const LEADING = 1.4;
const REGULAR = "Helvetica";
const BOLD = "Helvetica-Bold";
const LINK_TEXT = "Open this calendar in Calendar Generator";

/** Breaks text into lines no wider than `width`, splitting a word only if it can't fit on its own */
export function wrap(text: string, font: StandardFontName, size: number, width: number): string[] {
  const fits = (s: string) => stringWidth(s, font, size) <= width;
  const lines: string[] = [];
  let line = "";
  for (const word of safeText(text, font).split(" ")) {
    const joined = line ? `${line} ${word}` : word;
    if (fits(joined)) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (line && !fits(line + ch)) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  lines.push(line);
  return lines;
}

function addLink(doc: PDFDocument, page: PDFPage, rect: number[], url: string) {
  const annotation = doc.context.obj({
    Type: "Annot",
    Subtype: "Link",
    Rect: rect,
    Border: [0, 0, 0],
    A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
  });
  page.node.addAnnot(doc.context.register(annotation));
}

function sections(cal: Calendar): [heading: string, lines: string[]][] {
  const byDate = <T extends { date: string }>(rows: T[]) => [...rows].sort((a, b) => a.date.localeCompare(b.date));
  return [
    ["Title", [cal.title]],
    ["Dates", [`${displayDate(cal.startDate)} to ${displayDate(cal.endDate)}`]],
    ["Days of the week with classes", [WEEKDAY_NAMES.filter((_, i) => cal.weekdays[i]).join(", ")]],
    ["Day rotation", [cal.rotation.join(" • ")]],
    [
      "Days out of rotation",
      byDate(cal.skips).map(
        (s) => displayDate(s.date) + (s.endDate ? ` through ${displayDate(s.endDate)}` : ""),
      ),
    ],
    ["Rotation resets", byDate(cal.resets).map((r) => `${displayDate(r.date)} resets to “${r.letter}”`)],
    ["Labels", byDate(cal.labels).map((l) => `${displayDate(l.date)}: ${l.label}`)],
  ];
}

export interface SettingsLine {
  /** Counting from 0 */
  page: number;
  x: number;
  /** The baseline */
  y: number;
  text: string;
  font: StandardFontName;
  size: number;
  isLink?: boolean;
}

/** Places the text in the given number of columns, below a heading that spans the page */
function inColumns(layout: Layout, cal: Calendar, columns: number): SettingsLine[] {
  const fullWidth = layout.width - MARGIN * 2;
  const columnWidth = (fullWidth - GUTTER * (columns - 1)) / columns;
  const lines: SettingsLine[] = [];
  const top = layout.height - MARGIN;
  let page = 0;
  let column = 0;
  let columnTop = top;
  let y = top;

  const nextColumn = () => {
    column++;
    if (column === columns) {
      column = 0;
      page++;
      columnTop = top;
    }
    y = columnTop;
  };

  /** Writes one line below the last */
  const line = (text: string, font: StandardFontName = REGULAR, size = SIZE) => {
    if (y - size * LEADING < MARGIN) nextColumn();
    y -= size * LEADING;
    const placed: SettingsLine = { page, x: MARGIN + column * (columnWidth + GUTTER), y, text, font, size };
    lines.push(placed);
    return placed;
  };

  const paragraph = (text: string, font: StandardFontName = REGULAR, size = SIZE, width = columnWidth) => {
    for (const part of wrap(text, font, size, width)) line(part, font, size);
  };

  paragraph("Calendar settings", BOLD, 18, fullWidth);
  y -= SIZE / 2;
  const intro = "To change this calendar, open the link below. It opens the calendar as it was when this PDF was made.";
  paragraph(intro, REGULAR, SIZE, fullWidth);
  y -= SIZE / 2;
  line(LINK_TEXT, BOLD, 12).isLink = true;
  columnTop = y - SIZE;

  for (const [heading, texts] of sections(cal)) {
    y -= SIZE;
    // Keep a heading with at least its first line
    if (y - SIZE * LEADING * 2 < MARGIN) nextColumn();
    line(heading, BOLD);
    for (const text of texts.length ? texts : ["None"]) paragraph(text || "None");
  }

  return lines;
}

/** One column if that fits on a page, otherwise two */
export function arrangeSettings(layout: Layout, cal: Calendar): SettingsLine[] {
  const single = inColumns(layout, cal, 1);
  return single.every((l) => l.page === 0) ? single : inColumns(layout, cal, 2);
}

/** Adds the page (or pages, for a long calendar), the same size as the rest of the document */
export async function addSettingsPages(
  doc: PDFDocument,
  layout: Layout,
  cal: Calendar,
  link: string,
): Promise<void> {
  const fonts = await new DocumentFonts(doc).load([REGULAR, BOLD]);
  const blue = rgb(0.04, 0.36, 0.68);
  const pages: PDFPage[] = [];

  for (const { page: index, x, y, text, font, size, isLink } of arrangeSettings(layout, cal)) {
    const page = (pages[index] ??= doc.addPage([layout.width, layout.height]));
    page.drawText(text, { x, y, size, font: fonts(font), color: isLink ? blue : rgb(0, 0, 0) });
    if (isLink) {
      const right = x + stringWidth(text, font, size);
      page.drawLine({ start: { x, y: y - 2 }, end: { x: right, y: y - 2 }, thickness: 0.75, color: blue });
      addLink(doc, page, [x, y - 3, right, y + size], link);
    }
  }
}
