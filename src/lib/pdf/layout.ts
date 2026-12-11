/** Page geometry, ported from pdf.Layout */

import type { LayoutPreset, StandardFontName } from "../types";
import { getMaximumWidth } from "./fonts";

export interface LayoutOptions {
  width: number;
  height: number;
  margins: number;
  lineWidth: number;
  headerFont?: StandardFontName;
  letterFont?: StandardFontName;
  dateFont?: StandardFontName;
  titleFont?: StandardFontName;
  xPos?: number;
  yPos?: number;
  /** 0 means auto-size */
  titleFontSizeOverride?: number;
}

export class Layout {
  width: number;
  height: number;
  margins: number;
  lineWidth: number;

  headerFont: StandardFontName;
  letterFont: StandardFontName;
  dateFont: StandardFontName;
  titleFont: StandardFontName;

  xPos: number;
  yPos: number;
  titleFontSizeOverride: number;

  readonly headerPad = 1.5;

  constructor(o: LayoutOptions) {
    this.width = o.width;
    this.height = o.height;
    this.margins = o.margins;
    this.lineWidth = o.lineWidth;
    this.headerFont = o.headerFont ?? "Helvetica-Bold";
    this.letterFont = o.letterFont ?? "Helvetica";
    this.dateFont = o.dateFont ?? "Helvetica";
    this.titleFont = o.titleFont ?? "Helvetica-Bold";
    this.xPos = o.xPos ?? 0;
    this.yPos = o.yPos ?? 0;
    this.titleFontSizeOverride = o.titleFontSizeOverride ?? 0;
  }

  static fromPreset(p: LayoutPreset): Layout {
    return new Layout({
      width: p.width,
      height: p.height,
      margins: p.margins,
      lineWidth: p.lineWidth,
      headerFont: p.headerFont,
      letterFont: p.letterFont,
      dateFont: p.dateFont,
      titleFont: p.titleFont,
    });
  }

  get fonts(): StandardFontName[] {
    return [...new Set([this.headerFont, this.letterFont, this.dateFont, this.titleFont])];
  }

  /** The total height we have to fit everything into */
  get outerHeight(): number {
    return this.height - this.margins * 2;
  }

  /** The total width we have to fit everything into */
  get outerWidth(): number {
    return this.width - this.margins * 2;
  }

  /** Overall left position to start drawing at */
  get leftOffset(): number {
    return this.margins + this.xPos;
  }

  /** Overall bottom position to start drawing at */
  get bottomOffset(): number {
    return this.margins + this.yPos;
  }

  fontSizeForTitle(title: string): number {
    if (this.titleFontSizeOverride) return this.titleFontSizeOverride;
    return getMaximumWidth(title, this.outerWidth * 0.5, this.titleFont);
  }

  /**
   * Sub-layouts for drawing multiple calendars on one page, starting in the top left
   * and in reading order
   */
  subdivide(rowCount: number, colCount: number): Layout[] {
    const colPad = this.margins;
    const rowPad = this.margins / 2;

    const colWidth = (this.outerWidth - colPad * (colCount - 1)) / colCount;
    const rowHeight = (this.outerHeight - rowPad * (rowCount - 1)) / rowCount;

    const out: Layout[] = [];

    for (let row = 0; row < rowCount; row++) {
      // We're indexing from the top but drawing from the bottom
      const rowOffset = this.outerHeight - rowHeight * (row + 1) - rowPad * row + this.margins;

      for (let col = 0; col < colCount; col++) {
        const colOffset = this.margins + col * (colWidth + colPad);

        out.push(
          new Layout({
            width: colWidth,
            height: rowHeight,
            lineWidth: this.lineWidth,
            margins: 0,
            xPos: colOffset,
            yPos: rowOffset,
            // The Python version dropped these and fell back to the defaults
            headerFont: this.headerFont,
            letterFont: this.letterFont,
            dateFont: this.dateFont,
            titleFont: this.titleFont,
          }),
        );
      }
    }

    return out;
  }
}
