import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { defaultColorSets, defaultLayouts } from "../presets";
import type { Calendar } from "../types";
import { allMonthsPdf, onePagePdf, singleGridPdf } from "./documents";

const fixture: Calendar = {
  id: "fixture",
  title: "2026-2027",
  startDate: "2026-09-08",
  endDate: "2027-06-04",
  weekdays: [true, true, true, true, true, false, false],
  rotation: ["A", "B", "C", "D", "E", "F"],
  skips: [
    { date: "2026-11-25", endDate: "2026-11-27" },
    { date: "2026-12-21", endDate: "2027-01-01" },
    { date: "2027-03-15", endDate: "2027-03-26" },
  ],
  resets: [{ date: "2027-01-04", letter: "A" }],
  labels: [
    { date: "2026-11-25", label: "Thanksgiving Break" },
    { date: "2027-05-31", label: "Memorial Day — no school ✓" },
  ],
};

const MONTHS = 10; // Sep 2026 – Jun 2027

async function pageCount(bytes: Uint8Array) {
  return (await PDFDocument.load(bytes)).getPageCount();
}

describe("PDF documents", () => {
  for (const colorSet of defaultColorSets()) {
    for (const layout of defaultLayouts()) {
      const name = `${colorSet.name} / ${layout.name}`;

      it(`all months: ${name}`, async () => {
        const result = await allMonthsPdf(fixture, colorSet, layout);
        expect(await pageCount(result.bytes)).toBe(MONTHS);
        expect(result.filename).toBe("2026-2027 - All Months.pdf");
      });

      it(`one page: ${name}`, async () => {
        const result = await onePagePdf(fixture, colorSet, layout);
        expect(await pageCount(result.bytes)).toBe(1);
      });

      it(`single month: ${name}`, async () => {
        const result = await singleGridPdf(fixture, "2026-11-01", "2026-11-30", null, colorSet, layout);
        expect(await pageCount(result.bytes)).toBe(1);
      });
    }
  }

  const bw = defaultColorSets()[0];
  const letter = defaultLayouts()[0];

  it("draws header dividers", async () => {
    const result = await allMonthsPdf(fixture, { ...bw, divideHeader: true, line: "#db7734" }, letter);
    expect(await pageCount(result.bytes)).toBe(MONTHS);
  });

  it("draws a calendar with no rotation", async () => {
    const result = await allMonthsPdf({ ...fixture, rotation: [], resets: [] }, bw, letter);
    expect(await pageCount(result.bytes)).toBe(MONTHS);
  });

  it("draws a single-day custom range", async () => {
    const result = await singleGridPdf(fixture, "2026-09-08", "2026-09-08", "One day", bw, letter);
    expect(await pageCount(result.bytes)).toBe(1);
    expect(result.filename).toBe("2026-2027 - 2026-09-08 to 2026-09-08.pdf");
  });

  it("refuses an empty calendar", async () => {
    await expect(
      allMonthsPdf({ ...fixture, labels: [], weekdays: [false, false, false, false, false, false, false] }, bw, letter),
    ).rejects.toThrow(/no school days/);
  });
});
