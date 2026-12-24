/**
 * The three PDF documents, ported from views.py (pdf_single_grid, pdf_all_months, pdf_one_page),
 * each followed by its settings unless left out, and the settings on their own
 */

import { PDFDocument } from "pdf-lib";
import { monthYearTitle } from "../dates";
import { getGrid } from "../grid";
import { monthRange, monthsUsed } from "../months";
import { getDateLetterMap, getLabelMap } from "../rotation";
import type { Calendar, ColorSet, IsoDate, LayoutPreset } from "../types";
import { drawCalendar } from "./draw";
import { DocumentFonts, getMaximumWidth } from "./fonts";
import { Layout } from "./layout";
import { addSettingsPages } from "./settings";

const ONE_PAGE_COL_COUNT = 2;

export interface PdfResult {
  bytes: Uint8Array;
  filename: string;
}

/** `link` reopens the calendar; it is also the subject, which PDF readers show among a file's details */
async function newDocument(title: string, layout: Layout, link: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(title);
  doc.setCreator("Calendar Generator");
  doc.setProducer("Calendar Generator");
  doc.setSubject(link);
  const fonts = await new DocumentFonts(doc).load(layout.fonts);
  return { doc, fonts };
}

function fileSafe(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, "-").trim() || "Calendar";
}

/** A single grid from start to end, e.g. one month or a custom range */
export async function singleGridPdf(
  cal: Calendar,
  start: IsoDate,
  end: IsoDate,
  title: string | null,
  colorSet: ColorSet,
  preset: LayoutPreset,
  link: string,
  includeSettings = true,
): Promise<PdfResult> {
  const layout = Layout.fromPreset(preset);
  const grid = getGrid({
    letterMap: getDateLetterMap(cal),
    labelMap: getLabelMap(cal),
    start,
    end,
    customTitle: title,
  });

  const { doc, fonts } = await newDocument(grid.title, layout, link);
  const page = doc.addPage([layout.width, layout.height]);
  drawCalendar(page, fonts, grid, colorSet, layout);

  if (includeSettings) await addSettingsPages(doc, layout, cal, link);

  return {
    bytes: await doc.save(),
    filename: fileSafe(`${cal.title} - ${start} to ${end}`) + ".pdf",
  };
}

/** One month per page */
export async function allMonthsPdf(
  cal: Calendar,
  colorSet: ColorSet,
  preset: LayoutPreset,
  link: string,
  includeSettings = true,
): Promise<PdfResult> {
  const layout = Layout.fromPreset(preset);
  const letterMap = getDateLetterMap(cal);
  const labelMap = getLabelMap(cal);
  const months = monthsUsed(letterMap, labelMap);
  if (months.length === 0) throw new Error("This calendar has no school days to draw");

  const { doc, fonts } = await newDocument(cal.title, layout, link);

  for (const { year, month } of months) {
    const { start, end } = monthRange(year, month);
    const grid = getGrid({ letterMap, labelMap, start, end });
    const page = doc.addPage([layout.width, layout.height]);
    drawCalendar(page, fonts, grid, colorSet, layout);
  }

  if (includeSettings) await addSettingsPages(doc, layout, cal, link);

  return {
    bytes: await doc.save(),
    filename: fileSafe(`${cal.title} - All Months`) + ".pdf",
  };
}

/** Every month on one page, two columns */
export async function onePagePdf(
  cal: Calendar,
  colorSet: ColorSet,
  preset: LayoutPreset,
  link: string,
  includeSettings = true,
): Promise<PdfResult> {
  const layout = Layout.fromPreset(preset);
  const letterMap = getDateLetterMap(cal);
  const labelMap = getLabelMap(cal);
  const months = monthsUsed(letterMap, labelMap);
  if (months.length === 0) throw new Error("This calendar has no school days to draw");

  const rowCount = Math.ceil(months.length / ONE_PAGE_COL_COUNT);
  const subLayouts = layout.subdivide(rowCount, ONE_PAGE_COL_COUNT);

  // Every month shares the same title size, so they line up
  const titleFontSize = Math.min(
    ...months.map(({ year, month }) =>
      getMaximumWidth(monthYearTitle(year, month), subLayouts[0].outerWidth / 2, layout.titleFont),
    ),
  );

  const { doc, fonts } = await newDocument(cal.title, layout, link);
  const page = doc.addPage([layout.width, layout.height]);

  months.forEach(({ year, month }, i) => {
    const sub = subLayouts[i];
    sub.titleFontSizeOverride = titleFontSize;

    const { start, end } = monthRange(year, month);
    const grid = getGrid({ letterMap, labelMap, start, end });
    drawCalendar(page, fonts, grid, colorSet, sub);
  });

  if (includeSettings) await addSettingsPages(doc, layout, cal, link);

  return {
    bytes: await doc.save(),
    filename: fileSafe(`${cal.title} - One Page`) + ".pdf",
  };
}

/** Just the settings and the link, to keep a calendar without printing it */
export async function settingsPdf(cal: Calendar, preset: LayoutPreset, link: string): Promise<PdfResult> {
  const layout = Layout.fromPreset(preset);
  const { doc } = await newDocument(cal.title, layout, link);
  await addSettingsPages(doc, layout, cal, link);

  return {
    bytes: await doc.save(),
    filename: fileSafe(`${cal.title} - Settings`) + ".pdf",
  };
}
