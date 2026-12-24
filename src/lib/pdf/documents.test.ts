import { PDFArray, PDFDict, PDFDocument, PDFName, PDFString } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { defaultColorSets, defaultLayouts } from "../presets";
import type { Calendar } from "../types";
import { allMonthsPdf, onePagePdf, settingsPdf, singleGridPdf } from "./documents";

const fixture: Calendar = {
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

const link = "https://example.test/#/view?v=1&title=2026-2027&z=1";

async function pageCount(bytes: Uint8Array) {
  return (await PDFDocument.load(bytes)).getPageCount();
}

describe("PDF documents", () => {
  for (const colorSet of defaultColorSets()) {
    for (const layout of defaultLayouts()) {
      const name = `${colorSet.name} / ${layout.name}`;

      it(`all months: ${name}`, async () => {
        const result = await allMonthsPdf(fixture, colorSet, layout, link);
        expect(await pageCount(result.bytes)).toBe(MONTHS + 1);
        expect(result.filename).toBe("2026-2027 - All Months.pdf");
      });

      it(`one page: ${name}`, async () => {
        const result = await onePagePdf(fixture, colorSet, layout, link);
        expect(await pageCount(result.bytes)).toBe(2);
      });

      it(`single month: ${name}`, async () => {
        const result = await singleGridPdf(fixture, "2026-11-01", "2026-11-30", null, colorSet, layout, link);
        expect(await pageCount(result.bytes)).toBe(2);
      });
    }
  }

  const bw = defaultColorSets()[0];
  const letter = defaultLayouts()[0];

  it("draws header dividers", async () => {
    const result = await allMonthsPdf(fixture, { ...bw, divideHeader: true, line: "#db7734" }, letter, link);
    expect(await pageCount(result.bytes)).toBe(MONTHS + 1);
  });

  it("draws a calendar with no rotation", async () => {
    const result = await allMonthsPdf({ ...fixture, rotation: [], resets: [] }, bw, letter, link);
    expect(await pageCount(result.bytes)).toBe(MONTHS + 1);
  });

  it("draws a single-day custom range", async () => {
    const result = await singleGridPdf(fixture, "2026-09-08", "2026-09-08", "One day", bw, letter, link);
    expect(await pageCount(result.bytes)).toBe(2);
    expect(result.filename).toBe("2026-2027 - 2026-09-08 to 2026-09-08.pdf");
  });

  it("ends with a link back to the calendar, which is also in the metadata", async () => {
    const result = await allMonthsPdf(fixture, bw, letter, link);
    const doc = await PDFDocument.load(result.bytes);
    expect(doc.getSubject()).toBe(link);

    const annotations = doc.getPages().at(-1)!.node.lookup(PDFName.of("Annots"), PDFArray);
    const action = annotations.lookup(0, PDFDict).lookup(PDFName.of("A"), PDFDict);
    expect(action.lookup(PDFName.of("URI"), PDFString).asString()).toBe(link);
  });

  it("runs the settings onto more pages for a long calendar", async () => {
    const labels = Array.from({ length: 100 }, () => ({ date: "2026-10-01", label: "Exams" }));
    const result = await allMonthsPdf({ ...fixture, labels }, bw, letter, link);
    expect(await pageCount(result.bytes)).toBeGreaterThan(MONTHS + 1);
  });

  it("leaves the settings page out, keeping the link in the metadata", async () => {
    const hidden = { ...fixture, hideSettingsPage: true };
    const all = await allMonthsPdf(hidden, bw, letter, link);
    expect(await pageCount(all.bytes)).toBe(MONTHS);
    expect((await PDFDocument.load(all.bytes)).getSubject()).toBe(link);

    const one = await onePagePdf(hidden, bw, letter, link);
    expect(await pageCount(one.bytes)).toBe(1);
    const single = await singleGridPdf(hidden, "2026-11-01", "2026-11-30", null, bw, letter, link);
    expect(await pageCount(single.bytes)).toBe(1);
  });

  it("makes the settings on their own", async () => {
    const result = await settingsPdf(fixture, letter, link);
    expect(await pageCount(result.bytes)).toBe(1);
    expect(result.filename).toBe("2026-2027 - Settings.pdf");
  });

  it("refuses an empty calendar", async () => {
    await expect(
      allMonthsPdf({ ...fixture, labels: [], weekdays: [false, false, false, false, false, false, false] }, bw, letter, link),
    ).rejects.toThrow(/no school days/);
  });
});
