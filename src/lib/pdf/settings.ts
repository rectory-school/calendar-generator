/**
 * The last page of every PDF: a link that reopens the calendar, and the settings it was made from, so
 * that a kept or emailed PDF is enough to get the calendar back
 */

import { PDFString, rgb, type PDFDocument, type PDFPage } from "pdf-lib";
import { displayDate, WEEKDAY_NAMES } from "../dates";
import type { Calendar, StandardFontName } from "../types";
import { DocumentFonts, safeText, stringWidth } from "./fonts";
import type { Layout } from "./layout";

const MARGIN = 54;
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

/** Adds the page (or pages, for a long calendar), the same size as the rest of the document */
export async function addSettingsPages(
  doc: PDFDocument,
  layout: Layout,
  cal: Calendar,
  link: string,
): Promise<void> {
  const fonts = await new DocumentFonts(doc).load([REGULAR, BOLD]);
  const width = layout.width - MARGIN * 2;

  let page = doc.addPage([layout.width, layout.height]);
  let y = layout.height - MARGIN;

  /** Writes one line below the last, returning its baseline */
  const line = (text: string, font: StandardFontName = REGULAR, size = SIZE, color = rgb(0, 0, 0)) => {
    if (y - size * LEADING < MARGIN) {
      page = doc.addPage([layout.width, layout.height]);
      y = layout.height - MARGIN;
    }
    y -= size * LEADING;
    page.drawText(text, { x: MARGIN, y, size, font: fonts(font), color });
    return y;
  };

  const paragraph = (text: string, font: StandardFontName = REGULAR, size = SIZE) => {
    for (const part of wrap(text, font, size, width)) line(part, font, size);
  };

  paragraph("Calendar settings", BOLD, 18);
  y -= SIZE / 2;
  paragraph("To change this calendar, open the link below. It opens the calendar as it was when this PDF was made.");
  y -= SIZE / 2;

  const blue = rgb(0.04, 0.36, 0.68);
  const size = 12;
  const baseline = line(LINK_TEXT, BOLD, size, blue);
  const right = MARGIN + stringWidth(LINK_TEXT, BOLD, size);
  page.drawLine({ start: { x: MARGIN, y: baseline - 2 }, end: { x: right, y: baseline - 2 }, thickness: 0.75, color: blue });
  addLink(doc, page, [MARGIN, baseline - 3, right, baseline + size], link);

  for (const [heading, lines] of sections(cal)) {
    y -= SIZE;
    // Keep a heading with at least its first line
    if (y - SIZE * LEADING * 2 < MARGIN) y = 0;
    line(heading, BOLD);
    for (const text of lines.length ? lines : ["None"]) paragraph(text || "None");
  }
}
