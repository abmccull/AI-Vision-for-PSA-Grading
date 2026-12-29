import { assertRaster, grayscale, mean } from "./raster";
import type { QualityIssue, QualityReport, RasterImage } from "./types";

export const MIN_SHORT_EDGE = 480;
export const MAX_PIXELS = 20_000_000;
export const MIN_ASPECT = 0.52;
export const MAX_ASPECT = 0.92;
export const MIN_LUMA = 38;
export const MAX_LUMA = 226;
export const MIN_BLUR_VARIANCE = 18;
export const ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_FILE_BYTES = 12 * 1024 * 1024;

export function laplacianVariance(image: RasterImage): number {
  const gray = grayscale(image);
  const { width, height } = image;
  if (width < 3 || height < 3) {
    return 0;
  }

  let sum = 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const c = gray[y * width + x] ?? 0;
      const lap =
        -4 * c +
        (gray[y * width + (x - 1)] ?? 0) +
        (gray[y * width + (x + 1)] ?? 0) +
        (gray[(y - 1) * width + x] ?? 0) +
        (gray[(y + 1) * width + x] ?? 0);
      sum += lap;
      sumSq += lap * lap;
      count += 1;
    }
  }
  if (count === 0) {
    return 0;
  }
  const avg = sum / count;
  return sumSq / count - avg * avg;
}

export function meanLuma(image: RasterImage): number {
  const gray = grayscale(image);
  return mean(Array.from(gray));
}

export function validateFileMeta(file: { type: string; size: number }): QualityIssue[] {
  const issues: QualityIssue[] = [];
  if (!ACCEPTED_MIME_TYPES.includes(file.type as (typeof ACCEPTED_MIME_TYPES)[number])) {
    issues.push({
      code: "unsupported_type",
      message: "Use a JPEG, PNG, or WebP photo of the card.",
    });
  }
  if (file.size > MAX_FILE_BYTES) {
    issues.push({
      code: "too_large",
      message: "Keep the file under 12 MB so analysis stays responsive.",
    });
  }
  return issues;
}

export function assessQuality(image: RasterImage): QualityReport {
  assertRaster(image);
  const issues: QualityIssue[] = [];
  const shortEdge = Math.min(image.width, image.height);
  const pixels = image.width * image.height;
  const aspect = image.width / image.height;
  const blurVariance = laplacianVariance(image);
  const luma = meanLuma(image);

  if (shortEdge < MIN_SHORT_EDGE) {
    issues.push({
      code: "too_small",
      message: `Photo is too small (${image.width}×${image.height}). Use at least ${MIN_SHORT_EDGE}px on the short edge.`,
    });
  }
  if (pixels > MAX_PIXELS) {
    issues.push({
      code: "too_large",
      message: "Image resolution is too high for in-browser analysis.",
    });
  }
  if (aspect < MIN_ASPECT || aspect > MAX_ASPECT) {
    issues.push({
      code: "bad_aspect",
      message: "Frame the card in portrait orientation so the full border is visible.",
    });
  }
  if (luma < MIN_LUMA) {
    issues.push({
      code: "too_dark",
      message: "The photo is too dark. Use even lighting without heavy shadows.",
    });
  }
  if (luma > MAX_LUMA) {
    issues.push({
      code: "too_bright",
      message: "The photo is washed out. Reduce glare and overexposure.",
    });
  }
  if (blurVariance < MIN_BLUR_VARIANCE) {
    issues.push({
      code: "blurry",
      message: "The photo looks soft or out of focus. Retake it with a steady camera.",
    });
  }

  const sizeScore = clamp01(shortEdge / 900);
  const blurScore = clamp01(blurVariance / 80);
  const exposureScore = 1 - clamp01(Math.abs(luma - 128) / 128);
  const aspectScore = aspect >= MIN_ASPECT && aspect <= MAX_ASPECT ? 1 : 0.35;
  const score = clamp01(0.3 * sizeScore + 0.35 * blurScore + 0.2 * exposureScore + 0.15 * aspectScore);

  return {
    ok: issues.length === 0,
    score,
    issues,
    blurVariance,
    meanLuma: luma,
  };
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
