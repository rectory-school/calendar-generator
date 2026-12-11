import { describe, expect, it } from "vitest";
import { moveItem } from "./reorder";

describe("moveItem", () => {
  it("moves forward and backward", () => {
    const a = ["A", "B", "C", "D"];
    moveItem(a, 0, 2);
    expect(a).toEqual(["B", "C", "A", "D"]);
    moveItem(a, 3, 0);
    expect(a).toEqual(["D", "B", "C", "A"]);
  });

  it("ignores out-of-range and no-op moves", () => {
    const a = ["A", "B"];
    moveItem(a, 0, 0);
    moveItem(a, -1, 1);
    moveItem(a, 0, 5);
    expect(a).toEqual(["A", "B"]);
  });
});
