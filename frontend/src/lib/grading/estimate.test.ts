import { describe, expect, it } from "vitest";
import { combineSubgrades, estimateGrade, formatGrade, formatRatio, mapNumericGrade } from "./estimate";
import { makeSyntheticCard } from "./fixtures";
import { measureWear } from "./wear";
import { measureCentering } from "./centering";

describe("mapNumericGrade", () => {
  it("maps score bands onto the reported PSA-style range", () => {
    expect(mapNumericGrade(9.7)).toBe(10);
    expect(mapNumericGrade(8.6)).toBe(9);
    expect(mapNumericGrade(7.6)).toBe(8);
    expect(mapNumericGrade(6.6)).toBe(7);
    expect(mapNumericGrade(6.2)).toBe("below_7");
  });
});

describe("combineSubgrades", () => {
  it("caps the average by the worst attribute", () => {
    expect(combineSubgrades([10, 10, 10, 7])).toBeLessThan(8);
    expect(combineSubgrades([9, 9, 9, 9])).toBe(9);
  });
});

describe("estimateGrade", () => {
  it("returns a high estimate for a clean, centered synthetic card", () => {
    const estimate = estimateGrade(makeSyntheticCard());
    expect(estimate.quality.ok).toBe(true);
    expect(estimate.grade === 10 || estimate.grade === 9 || estimate.grade === 8).toBe(true);
    expect(estimate.confidence).toBeGreaterThan(0.3);
    expect(estimate.notes[0]).toMatch(/unofficial/i);
  });

  it("lowers corner and edge scores when whitening is present", () => {
    const clean = makeSyntheticCard();
    const worn = makeSyntheticCard({ cornerWear: true, edgeWear: true });
    const cleanWear = measureWear(clean, measureCentering(clean));
    const wornWear = measureWear(worn, measureCentering(worn));
    expect(wornWear.cornerWhitening).toBeGreaterThan(cleanWear.cornerWhitening);
    expect(wornWear.corners).toBeLessThanOrEqual(cleanWear.corners);
  });

  it("reduces confidence when quality checks fail", () => {
    const good = estimateGrade(makeSyntheticCard());
    const small = estimateGrade(makeSyntheticCard({ width: 220, height: 300 }));
    expect(small.quality.ok).toBe(false);
    expect(small.confidence).toBeLessThan(good.confidence);
  });
});

describe("format helpers", () => {
  it("formats ratios and grades for display", () => {
    expect(formatRatio(0.55)).toBe("55/45");
    expect(formatGrade(9)).toBe("9");
    expect(formatGrade("below_7")).toBe("<7");
  });
});
