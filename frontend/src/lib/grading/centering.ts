import { assertRaster, clamp, lumaAt } from "./raster";
import type { CenteringReport, RasterImage, Rect } from "./types";

function columnMean(image: RasterImage, x: number, y0: number, y1: number): number {
  let sum = 0;
  let count = 0;
  for (let y = y0; y < y1; y += 1) {
    sum += lumaAt(image, x, y);
    count += 1;
  }
  return count === 0 ? 0 : sum / count;
}

function rowMean(image: RasterImage, y: number, x0: number, x1: number): number {
  let sum = 0;
  let count = 0;
  for (let x = x0; x < x1; x += 1) {
    sum += lumaAt(image, x, y);
    count += 1;
  }
  return count === 0 ? 0 : sum / count;
}

function findEdge(
  length: number,
  sample: (index: number) => number,
  fromStart: boolean,
  threshold: number,
): number {
  if (fromStart) {
    for (let i = 0; i < length; i += 1) {
      if (Math.abs(sample(i) - sample(0)) >= threshold) {
        return i;
      }
    }
    return 0;
  }
  const last = sample(length - 1);
  for (let i = length - 1; i >= 0; i -= 1) {
    if (Math.abs(sample(i) - last) >= threshold) {
      return i;
    }
  }
  return length - 1;
}

export function detectCardBox(image: RasterImage): Rect {
  assertRaster(image);
  const threshold = 18;
  const left = findEdge(image.width, (x) => columnMean(image, x, 0, image.height), true, threshold);
  const right = findEdge(image.width, (x) => columnMean(image, x, 0, image.height), false, threshold);
  const top = findEdge(image.height, (y) => rowMean(image, y, 0, image.width), true, threshold);
  const bottom = findEdge(image.height, (y) => rowMean(image, y, 0, image.width), false, threshold);

  const x = clamp(left, 0, image.width - 2);
  const y = clamp(top, 0, image.height - 2);
  const width = clamp(right - left + 1, 2, image.width - x);
  const height = clamp(bottom - top + 1, 2, image.height - y);
  return { x, y, width, height };
}

function innerEdge(
  image: RasterImage,
  box: Rect,
  side: "left" | "right" | "top" | "bottom",
): number {
  const threshold = 22;
  if (side === "left" || side === "right") {
    const start = side === "left" ? box.x : box.x + box.width - 1;
    const dir = side === "left" ? 1 : -1;
    const limit = Math.floor(box.width * 0.35);
    const borderLuma = columnMean(image, start, box.y, box.y + box.height);
    for (let step = 1; step < limit; step += 1) {
      const x = start + dir * step;
      if (Math.abs(columnMean(image, x, box.y, box.y + box.height) - borderLuma) >= threshold) {
        return step;
      }
    }
    return Math.max(1, Math.floor(box.width * 0.06));
  }

  const start = side === "top" ? box.y : box.y + box.height - 1;
  const dir = side === "top" ? 1 : -1;
  const limit = Math.floor(box.height * 0.35);
  const borderLuma = rowMean(image, start, box.x, box.x + box.width);
  for (let step = 1; step < limit; step += 1) {
    const y = start + dir * step;
    if (Math.abs(rowMean(image, y, box.x, box.x + box.width) - borderLuma) >= threshold) {
      return step;
    }
  }
  return Math.max(1, Math.floor(box.height * 0.06));
}

export function centeringScoreFromRatio(ratio: number): number {
  const worse = Math.min(ratio, 1 - ratio);
  if (worse >= 0.45) return 10;
  if (worse >= 0.4) return 9;
  if (worse >= 0.35) return 8;
  if (worse >= 0.3) return 7;
  if (worse >= 0.25) return 6;
  if (worse >= 0.2) return 5;
  return 4;
}

export function measureCentering(image: RasterImage): CenteringReport {
  const cardBox = detectCardBox(image);
  const left = innerEdge(image, cardBox, "left");
  const right = innerEdge(image, cardBox, "right");
  const top = innerEdge(image, cardBox, "top");
  const bottom = innerEdge(image, cardBox, "bottom");
  const horizontalTotal = left + right;
  const verticalTotal = top + bottom;
  const horizontalRatio = horizontalTotal === 0 ? 0.5 : left / horizontalTotal;
  const verticalRatio = verticalTotal === 0 ? 0.5 : top / verticalTotal;
  const score = Math.min(
    centeringScoreFromRatio(horizontalRatio),
    centeringScoreFromRatio(verticalRatio),
  );

  const innerBox: Rect = {
    x: cardBox.x + left,
    y: cardBox.y + top,
    width: Math.max(1, cardBox.width - left - right),
    height: Math.max(1, cardBox.height - top - bottom),
  };

  return {
    left,
    right,
    top,
    bottom,
    horizontalRatio,
    verticalRatio,
    score,
    cardBox,
    innerBox,
  };
}
