import { chromaAt, clamp, lumaAt, mean } from "./raster";
import type { CenteringReport, RasterImage, Rect, WearReport } from "./types";

function sampleRegion(image: RasterImage, rect: Rect): { luma: number; chroma: number; whitening: number } {
  const lumas: number[] = [];
  const chromas: number[] = [];
  const x0 = clamp(Math.floor(rect.x), 0, image.width - 1);
  const y0 = clamp(Math.floor(rect.y), 0, image.height - 1);
  const x1 = clamp(Math.ceil(rect.x + rect.width), 1, image.width);
  const y1 = clamp(Math.ceil(rect.y + rect.height), 1, image.height);

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      lumas.push(lumaAt(image, x, y));
      chromas.push(chromaAt(image, x, y));
    }
  }

  const medianLuma = median(lumas);
  const medianChroma = median(chromas);
  let worn = 0;
  for (let i = 0; i < lumas.length; i += 1) {
    const luma = lumas[i] ?? 0;
    const chroma = chromas[i] ?? 0;
    const brighterChip = luma >= medianLuma + 18 && chroma <= medianChroma + 6;
    const paleFray = luma >= 228 && chroma <= 24 && luma >= medianLuma + 8;
    if (brighterChip || paleFray) {
      worn += 1;
    }
  }

  return {
    luma: mean(lumas),
    chroma: mean(chromas),
    whitening: lumas.length === 0 ? 0 : worn / lumas.length,
  };
}

function median(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
  }
  return sorted[mid] ?? 0;
}

function wearScoreFromWhitening(whitening: number): number {
  if (whitening <= 0.02) return 10;
  if (whitening <= 0.05) return 9;
  if (whitening <= 0.1) return 8;
  if (whitening <= 0.18) return 7;
  if (whitening <= 0.28) return 6;
  return 5;
}

function cornerRects(box: Rect): Rect[] {
  const size = Math.max(6, Math.floor(Math.min(box.width, box.height) * 0.08));
  return [
    { x: box.x, y: box.y, width: size, height: size },
    { x: box.x + box.width - size, y: box.y, width: size, height: size },
    { x: box.x, y: box.y + box.height - size, width: size, height: size },
    { x: box.x + box.width - size, y: box.y + box.height - size, width: size, height: size },
  ];
}

function edgeRects(box: Rect): Rect[] {
  const t = Math.max(4, Math.floor(Math.min(box.width, box.height) * 0.035));
  return [
    { x: box.x + t, y: box.y, width: box.width - 2 * t, height: t },
    { x: box.x + t, y: box.y + box.height - t, width: box.width - 2 * t, height: t },
    { x: box.x, y: box.y + t, width: t, height: box.height - 2 * t },
    { x: box.x + box.width - t, y: box.y + t, width: t, height: box.height - 2 * t },
  ];
}

function surfaceDefectRatio(image: RasterImage, inner: Rect): number {
  const x0 = clamp(Math.floor(inner.x + inner.width * 0.08), 1, image.width - 2);
  const y0 = clamp(Math.floor(inner.y + inner.height * 0.08), 1, image.height - 2);
  const x1 = clamp(Math.ceil(inner.x + inner.width * 0.92), 2, image.width - 1);
  const y1 = clamp(Math.ceil(inner.y + inner.height * 0.92), 2, image.height - 1);
  let defects = 0;
  let count = 0;
  for (let y = y0; y < y1; y += 2) {
    for (let x = x0; x < x1; x += 2) {
      const c = lumaAt(image, x, y);
      const dx = Math.abs(c - lumaAt(image, x + 1, y));
      const dy = Math.abs(c - lumaAt(image, x, y + 1));
      if (dx + dy > 70) {
        defects += 1;
      }
      count += 1;
    }
  }
  return count === 0 ? 0 : defects / count;
}

function surfaceScoreFromDefects(ratio: number): number {
  if (ratio <= 0.01) return 10;
  if (ratio <= 0.025) return 9;
  if (ratio <= 0.05) return 8;
  if (ratio <= 0.09) return 7;
  if (ratio <= 0.14) return 6;
  return 5;
}

export function measureWear(image: RasterImage, centering: CenteringReport): WearReport {
  const corners = cornerRects(centering.cardBox).map((rect) => sampleRegion(image, rect));
  const edges = edgeRects(centering.cardBox).map((rect) => sampleRegion(image, rect));
  const cornerWhitening = mean(corners.map((sample) => sample.whitening));
  const edgeWhitening = mean(edges.map((sample) => sample.whitening));
  const inner = centering.innerBox ?? centering.cardBox;
  const defectRatio = surfaceDefectRatio(image, inner);

  return {
    corners: wearScoreFromWhitening(cornerWhitening),
    edges: wearScoreFromWhitening(edgeWhitening),
    surface: surfaceScoreFromDefects(defectRatio),
    cornerWhitening,
    edgeWhitening,
    surfaceDefectRatio: defectRatio,
  };
}
