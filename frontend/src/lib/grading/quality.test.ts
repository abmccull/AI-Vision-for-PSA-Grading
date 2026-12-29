import { describe, expect, it } from "vitest";
import { makeSyntheticCard } from "./fixtures";
import { assessQuality, validateFileMeta } from "./quality";
import { createRaster } from "./raster";

describe("validateFileMeta", () => {
  it("accepts jpeg photos under the size cap", () => {
    expect(validateFileMeta({ type: "image/jpeg", size: 1024 })).toEqual([]);
  });

  it("rejects unsupported types and oversized files", () => {
    const issues = validateFileMeta({ type: "application/pdf", size: 20 * 1024 * 1024 });
    expect(issues.map((issue) => issue.code)).toEqual(["unsupported_type", "too_large"]);
  });
});

describe("assessQuality", () => {
  it("passes a sharp, well-lit portrait card photo", () => {
    const report = assessQuality(makeSyntheticCard());
    expect(report.ok).toBe(true);
    expect(report.issues).toEqual([]);
    expect(report.score).toBeGreaterThan(0.4);
  });

  it("flags undersized images", () => {
    const report = assessQuality(makeSyntheticCard({ width: 200, height: 280 }));
    expect(report.issues.some((issue) => issue.code === "too_small")).toBe(true);
  });

  it("flags landscape framing", () => {
    const report = assessQuality(makeSyntheticCard({ width: 700, height: 500 }));
    expect(report.issues.some((issue) => issue.code === "bad_aspect")).toBe(true);
  });

  it("flags dark frames", () => {
    const dark = createRaster(500, 700, [8, 8, 8, 255]);
    const report = assessQuality(dark);
    expect(report.issues.some((issue) => issue.code === "too_dark")).toBe(true);
  });

  it("flags blurry frames", () => {
    const report = assessQuality(makeSyntheticCard({ blur: true }));
    expect(report.blurVariance).toBeLessThan(assessQuality(makeSyntheticCard()).blurVariance);
  });
});
