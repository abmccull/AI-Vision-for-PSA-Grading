import { createRaster, fillRect } from "./raster";
import type { RasterImage } from "./types";

export interface SyntheticCardOptions {
  width?: number;
  height?: number;
  margin?: number;
  leftBorder?: number;
  rightBorder?: number;
  topBorder?: number;
  bottomBorder?: number;
  background?: [number, number, number, number];
  borderColor?: [number, number, number, number];
  faceColor?: [number, number, number, number];
  cornerWear?: boolean;
  edgeWear?: boolean;
  blur?: boolean;
}

export function makeSyntheticCard(options: SyntheticCardOptions = {}): RasterImage {
  const width = options.width ?? 500;
  const height = options.height ?? 700;
  const margin = options.margin ?? 24;
  const leftBorder = options.leftBorder ?? 28;
  const rightBorder = options.rightBorder ?? 28;
  const topBorder = options.topBorder ?? 32;
  const bottomBorder = options.bottomBorder ?? 32;
  const image = createRaster(width, height, options.background ?? [36, 40, 44, 255]);
  const card = {
    x: margin,
    y: margin,
    width: width - margin * 2,
    height: height - margin * 2,
  };
  fillRect(image, card, options.borderColor ?? [232, 224, 206, 255]);
  fillRect(
    image,
    {
      x: card.x + leftBorder,
      y: card.y + topBorder,
      width: card.width - leftBorder - rightBorder,
      height: card.height - topBorder - bottomBorder,
    },
    options.faceColor ?? [48, 86, 140, 255],
  );

  if (options.cornerWear) {
    const size = 22;
    fillRect(image, { x: card.x, y: card.y, width: size, height: size }, [245, 245, 245, 255]);
    fillRect(
      image,
      { x: card.x + card.width - size, y: card.y, width: size, height: size },
      [245, 245, 245, 255],
    );
  }

  if (options.edgeWear) {
    fillRect(
      image,
      { x: card.x + 40, y: card.y, width: card.width - 80, height: 10 },
      [248, 248, 248, 255],
    );
  }

  if (options.blur) {
    boxBlur(image, 4);
  }

  addTexture(image);
  return image;
}

function addTexture(image: RasterImage): void {
  for (let i = 0; i < image.data.length; i += 16) {
    const delta = ((i / 16) % 7) - 3;
    image.data[i] = clampByte((image.data[i] ?? 0) + delta);
    image.data[i + 1] = clampByte((image.data[i + 1] ?? 0) + delta);
    image.data[i + 2] = clampByte((image.data[i + 2] ?? 0) + delta);
  }
}

function boxBlur(image: RasterImage, radius: number): void {
  const copy = new Uint8ClampedArray(image.data);
  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let oy = -radius; oy <= radius; oy += 1) {
        for (let ox = -radius; ox <= radius; ox += 1) {
          const sx = x + ox;
          const sy = y + oy;
          if (sx < 0 || sy < 0 || sx >= image.width || sy >= image.height) {
            continue;
          }
          const i = (sy * image.width + sx) * 4;
          r += copy[i] ?? 0;
          g += copy[i + 1] ?? 0;
          b += copy[i + 2] ?? 0;
          count += 1;
        }
      }
      const i = (y * image.width + x) * 4;
      image.data[i] = Math.round(r / count);
      image.data[i + 1] = Math.round(g / count);
      image.data[i + 2] = Math.round(b / count);
    }
  }
}

function clampByte(value: number): number {
  return Math.min(255, Math.max(0, value));
}
