import type { RasterImage, Rect } from "./types";

export function assertRaster(image: RasterImage): void {
  if (image.width <= 0 || image.height <= 0) {
    throw new Error("Image dimensions must be positive.");
  }
  if (image.data.length !== image.width * image.height * 4) {
    throw new Error("Raster buffer length does not match dimensions.");
  }
}

export function pixelIndex(image: RasterImage, x: number, y: number): number {
  return (y * image.width + x) * 4;
}

export function lumaAt(image: RasterImage, x: number, y: number): number {
  const i = pixelIndex(image, x, y);
  const r = image.data[i] ?? 0;
  const g = image.data[i + 1] ?? 0;
  const b = image.data[i + 2] ?? 0;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function chromaAt(image: RasterImage, x: number, y: number): number {
  const i = pixelIndex(image, x, y);
  const r = image.data[i] ?? 0;
  const g = image.data[i + 1] ?? 0;
  const b = image.data[i + 2] ?? 0;
  return Math.max(r, g, b) - Math.min(r, g, b);
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function createRaster(
  width: number,
  height: number,
  fill: [number, number, number, number] = [0, 0, 0, 255],
): RasterImage {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = fill[0];
    data[i + 1] = fill[1];
    data[i + 2] = fill[2];
    data[i + 3] = fill[3];
  }
  return { width, height, data };
}

export function fillRect(
  image: RasterImage,
  rect: Rect,
  color: [number, number, number, number],
): void {
  const x0 = clamp(Math.floor(rect.x), 0, image.width);
  const y0 = clamp(Math.floor(rect.y), 0, image.height);
  const x1 = clamp(Math.ceil(rect.x + rect.width), 0, image.width);
  const y1 = clamp(Math.ceil(rect.y + rect.height), 0, image.height);
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = pixelIndex(image, x, y);
      image.data[i] = color[0];
      image.data[i + 1] = color[1];
      image.data[i + 2] = color[2];
      image.data[i + 3] = color[3];
    }
  }
}

export function grayscale(image: RasterImage): Float32Array {
  const out = new Float32Array(image.width * image.height);
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      out[y * image.width + x] = lumaAt(image, x, y);
    }
  }
  return out;
}

export function rectContains(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.width && y < rect.y + rect.height;
}
