import { describe, expect, it } from "vitest";
import { centeringScoreFromRatio, detectCardBox, measureCentering } from "./centering";
import { makeSyntheticCard } from "./fixtures";

describe("centeringScoreFromRatio", () => {
  it("scores near-perfect centering as 10", () => {
    expect(centeringScoreFromRatio(0.5)).toBe(10);
    expect(centeringScoreFromRatio(0.46)).toBe(10);
  });

  it("drops as the card becomes more off-center", () => {
    expect(centeringScoreFromRatio(0.4)).toBe(9);
    expect(centeringScoreFromRatio(0.32)).toBe(7);
    expect(centeringScoreFromRatio(0.18)).toBe(4);
  });
});

describe("detectCardBox", () => {
  it("finds the card against a dark background", () => {
    const image = makeSyntheticCard({ margin: 30 });
    const box = detectCardBox(image);
    expect(box.x).toBeGreaterThan(10);
    expect(box.y).toBeGreaterThan(10);
    expect(box.width).toBeGreaterThan(image.width * 0.7);
    expect(box.height).toBeGreaterThan(image.height * 0.7);
  });
});

describe("measureCentering", () => {
  it("reports balanced borders as well centered", () => {
    const report = measureCentering(
      makeSyntheticCard({ leftBorder: 30, rightBorder: 30, topBorder: 34, bottomBorder: 34 }),
    );
    expect(report.horizontalRatio).toBeGreaterThan(0.4);
    expect(report.horizontalRatio).toBeLessThan(0.6);
    expect(report.score).toBeGreaterThanOrEqual(8);
  });

  it("detects a left-heavy border split", () => {
    const balanced = measureCentering(makeSyntheticCard({ leftBorder: 30, rightBorder: 30 }));
    const shifted = measureCentering(makeSyntheticCard({ leftBorder: 54, rightBorder: 12 }));
    expect(shifted.horizontalRatio).toBeGreaterThan(balanced.horizontalRatio);
    expect(shifted.score).toBeLessThanOrEqual(balanced.score);
  });

  it("keeps the outer border when the card fills the frame", () => {
    const cropped = measureCentering(
      makeSyntheticCard({ margin: 0, leftBorder: 54, rightBorder: 12 }),
    );
    expect(cropped.cardBox.x).toBeLessThan(8);
    expect(cropped.horizontalRatio).toBeGreaterThan(0.7);
    expect(cropped.score).toBeLessThanOrEqual(6);
  });
});
