/** Draws one calendar grid onto a PDF page, ported from pdf.CalendarGenerator */

import { rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import { parts } from "../dates";
import type { CalendarGrid, ColorSet, HexColor, StandardFontName } from "../types";
import { getDescent, getMaximumWidth, safeText, stringWidth } from "./fonts";
import type { Layout } from "./layout";

export function hexToRgb(hex: HexColor): RGB {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return rgb(0, 0, 0);
  return rgb(parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255);
}

export type FontLookup = (name: StandardFontName) => PDFFont;

/** The computed sizes for a grid in a layout (CalendarGenerator's cached properties) */
export class GridMetrics {
  readonly columnCount: number;
  readonly rowCount: number;
  readonly columnWidth: number;
  readonly titleFontSize: number;
  readonly totalGridHeight: number;
  readonly headerFontSize: number;
  readonly headerHeight: number;
  readonly rowHeight: number;
  readonly gridHeight: number;
  readonly letterFontSize: number;
  readonly dateFontSize: number;

  constructor(
    readonly grid: CalendarGrid,
    readonly colorSet: ColorSet,
    readonly layout: Layout,
  ) {
    const lw = layout.lineWidth;

    this.columnCount = grid.headers.length;
    this.rowCount = grid.grid.length;

    this.columnWidth = (layout.outerWidth - lw * (this.columnCount + 1)) / this.columnCount;

    this.titleFontSize = layout.fontSizeForTitle(grid.title);
    this.totalGridHeight = layout.outerHeight - this.titleFontSize;

    // Header font: upper bound keeps the header at most squarish
    let maxHeaderWidth = this.columnWidth * 0.8;
    if (colorSet.divideHeader) maxHeaderWidth -= lw;
    let headerSize = this.columnWidth;
    for (const header of grid.headers) {
      headerSize = Math.min(headerSize, getMaximumWidth(header, maxHeaderWidth, layout.headerFont));
    }
    this.headerFontSize = headerSize;
    this.headerHeight = layout.headerPad * this.headerFontSize;

    this.rowHeight =
      (layout.outerHeight - this.titleFontSize - this.headerHeight - lw * this.rowCount) /
      this.rowCount;

    this.gridHeight = this.totalGridHeight - this.headerHeight;

    const letters = new Set<string>();
    const days = new Set<string>();
    for (const row of grid.grid) {
      for (const cell of row) {
        if (!cell) continue;
        days.add(String(parts(cell.date).day));
        if (cell.letter) letters.add(cell.letter);
      }
    }

    // Letters get 80% of the cell width, and at most the row height.
    // (The Python version measured letters with the date font.)
    let letterSize = this.rowHeight;
    for (const letter of letters) {
      letterSize = Math.min(
        letterSize,
        getMaximumWidth(letter, this.columnWidth * 0.8, layout.letterFont),
      );
    }
    this.letterFontSize = letterSize;

    // Dates get the lesser of half the cell, or 60% of the space beside the widest letter
    const maxLetterWidth = Math.max(
      0,
      ...[...letters].map((l) => stringWidth(l, layout.letterFont, this.letterFontSize)),
    );
    const spaceAvailable = Math.min(
      (this.columnWidth - maxLetterWidth) * 0.6,
      this.columnWidth / 2,
    );
    const theoreticalMax = Math.min(
      ...[...days].map((d) => getMaximumWidth(d, spaceAvailable, layout.dateFont)),
    );
    this.dateFontSize = Math.min(theoreticalMax, (layout.outerHeight / this.rowCount) * 0.5);
  }
}

export function drawCalendar(
  page: PDFPage,
  fonts: FontLookup,
  grid: CalendarGrid,
  colorSet: ColorSet,
  layout: Layout,
): void {
  if (grid.headers.length === 0 || grid.grid.length === 0) {
    throw new Error(`"${grid.title}" has no days to draw`);
  }

  const m = new GridMetrics(grid, colorSet, layout);
  const lw = layout.lineWidth;

  const text = (
    value: string,
    x: number,
    y: number,
    font: StandardFontName,
    size: number,
    color: HexColor,
    align: "left" | "center" | "right" = "left",
  ) => {
    const safe = safeText(value, font);
    const width = stringWidth(safe, font, size);
    const dx = align === "center" ? width / 2 : align === "right" ? width : 0;
    page.drawText(safe, { x: x - dx, y, size, font: fonts(font), color: hexToRgb(color) });
  };

  const rect = (x: number, y: number, width: number, height: number, color: HexColor) => {
    page.drawRectangle({ x, y, width, height, color: hexToRgb(color), borderWidth: 0 });
  };

  // Title
  {
    const descent = getDescent(layout.titleFont, m.titleFontSize);
    const y = layout.bottomOffset + m.totalGridHeight - descent;
    text(grid.title, layout.leftOffset, y, layout.titleFont, m.titleFontSize, colorSet.title);
  }

  // Frame background
  rect(layout.leftOffset, layout.bottomOffset, layout.outerWidth, m.totalGridHeight, colorSet.line);

  // Header
  {
    const descent = getDescent(layout.headerFont, m.headerFontSize);
    const y =
      layout.bottomOffset + m.gridHeight + (m.headerHeight - m.headerFontSize) / 2 - descent;

    let left = layout.leftOffset + lw;

    grid.headers.forEach((header, i) => {
      const center = left + m.columnWidth / 2;
      text(header, center, y, layout.headerFont, m.headerFontSize, colorSet.headerText, "center");

      if (colorSet.divideHeader && i > 0) {
        const bottom = layout.bottomOffset + m.gridHeight;
        const top = bottom + m.headerHeight;
        const x = left - lw / 2;
        page.drawLine({
          start: { x, y: bottom },
          end: { x, y: top },
          thickness: lw,
          color: hexToRgb(colorSet.innerGrid),
        });
      }

      left += m.columnWidth + lw;
    });
  }

  // Grid cells
  {
    let bottom = layout.bottomOffset + lw;
    for (let r = 0; r < m.rowCount; r++) {
      let left = layout.leftOffset + lw;
      for (let c = 0; c < m.columnCount; c++) {
        rect(left, bottom, m.columnWidth, m.rowHeight, colorSet.innerGrid);
        left += m.columnWidth + lw;
      }
      bottom += m.rowHeight + lw;
    }
  }

  // Dates
  {
    const descent = getDescent(layout.dateFont, m.dateFontSize);
    let top = layout.bottomOffset + m.gridHeight - m.dateFontSize - descent;

    for (const row of grid.grid) {
      let right = layout.leftOffset + lw + m.columnWidth - m.columnWidth * 0.025;

      for (const cell of row) {
        if (cell) {
          const day = String(parts(cell.date).day);
          text(day, right, top, layout.dateFont, m.dateFontSize, colorSet.date, "right");
        }
        right += lw + m.columnWidth;
      }

      top -= lw + m.rowHeight;
    }
  }

  // Letters and labels
  {
    // Starts at the top; subtracting the row as each row is entered makes it the bottom
    let bottom = layout.bottomOffset + m.gridHeight + lw;

    for (const row of grid.grid) {
      let left = layout.leftOffset - m.columnWidth;
      bottom -= m.rowHeight + lw;

      for (const cell of row) {
        left += lw + m.columnWidth;
        if (!cell) continue;

        const center = left + m.columnWidth / 2;
        let labelFontSize = 0;

        if (cell.label) {
          const maxSize = getMaximumWidth(cell.label, m.columnWidth * 0.9, layout.letterFont);
          labelFontSize = Math.min(maxSize, m.rowHeight / 3);

          const descent = getDescent(layout.letterFont, labelFontSize);
          text(cell.label, center, bottom - descent, layout.letterFont, labelFontSize, colorSet.label, "center");
        }

        if (cell.letter) {
          let letterFontSize = m.letterFontSize;
          if (labelFontSize) {
            letterFontSize = Math.min(m.letterFontSize, m.rowHeight - labelFontSize);
          }

          const x = left + m.columnWidth * 0.05;
          const y = bottom + m.rowHeight * 0.1 + labelFontSize;
          text(cell.letter, x, y, layout.letterFont, letterFontSize, colorSet.letter);
        }
      }
    }
  }
}
