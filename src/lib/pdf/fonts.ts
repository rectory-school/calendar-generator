/**
 * Font metrics for the standard-14 PDF fonts. These need no font files: every PDF viewer
 * has them, and pdf-lib ships their AFM metrics.
 */

import { StandardFontEmbedder, StandardFonts, type PDFDocument, type PDFFont } from "pdf-lib";
import type { StandardFontName } from "../types";

const embedders = new Map<StandardFontName, StandardFontEmbedder>();

function embedder(font: StandardFontName): StandardFontEmbedder {
  let e = embedders.get(font);
  if (!e) {
    e = StandardFontEmbedder.for(font as unknown as Parameters<typeof StandardFontEmbedder.for>[0]);
    embedders.set(font, e);
  }
  return e;
}

/** reportlab stringWidth */
export function stringWidth(text: string, font: StandardFontName, size: number): number {
  return embedder(font).widthOfTextAtSize(safeText(text, font), size);
}

/** reportlab getAscentDescent: descent is negative, like the AFM value */
export function getAscentDescent(font: StandardFontName, size: number): [number, number] {
  const afm = embedder(font).font;
  const ascent = (afm.Ascender ?? 718) as number;
  const descent = (afm.Descender ?? -207) as number;
  return [(ascent * size) / 1000, (descent * size) / 1000];
}

/** pdf.get_decent */
export function getDescent(font: StandardFontName, size: number): number {
  return getAscentDescent(font, size)[1];
}

const maxWidthCache = new Map<string, number>();

/** pdf.get_maximum_width: the font size that makes `text` exactly `maximum` wide */
export function getMaximumWidth(text: string, maximum: number, font: StandardFontName): number {
  const key = `${font}\u0000${maximum}\u0000${text}`;
  let size = maxWidthCache.get(key);
  if (size === undefined) {
    const fontSize = 12;
    const width = stringWidth(text, font, fontSize);
    size = width > 0 ? (maximum / width) * fontSize : maximum;
    maxWidthCache.set(key, size);
  }
  return size;
}

const safeTextCache = new Map<string, string>();

/**
 * Standard fonts only cover WinAnsi (Latin-1 plus a few extras). Replace anything else
 * with "?" instead of failing the whole PDF.
 */
export function safeText(text: string, font: StandardFontName): string {
  const key = `${font}\u0000${text}`;
  const cached = safeTextCache.get(key);
  if (cached !== undefined) return cached;

  const e = embedder(font);
  let out = "";
  for (const ch of text) {
    try {
      e.encodeText(ch);
      out += ch;
    } catch {
      out += "?";
    }
  }
  safeTextCache.set(key, out);
  return out;
}

/** Embeds fonts into one document on first use */
export class DocumentFonts {
  private fonts = new Map<StandardFontName, Promise<PDFFont>>();

  constructor(private doc: PDFDocument) {}

  get(font: StandardFontName): Promise<PDFFont> {
    let f = this.fonts.get(font);
    if (!f) {
      f = this.doc.embedFont(font as StandardFonts);
      this.fonts.set(font, f);
    }
    return f;
  }

  /** Embed all the fonts a layout uses, returning a sync lookup for drawing */
  async load(names: StandardFontName[]): Promise<(name: StandardFontName) => PDFFont> {
    const loaded = new Map<StandardFontName, PDFFont>();
    for (const name of names) loaded.set(name, await this.get(name));
    return (name) => {
      const f = loaded.get(name);
      if (!f) throw new Error(`Font not loaded: ${name}`);
      return f;
    };
  }
}
