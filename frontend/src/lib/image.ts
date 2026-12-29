import type { RasterImage } from "./grading/types";

const MAX_EDGE = 1200;

export async function fileToRaster(file: File): Promise<{ raster: RasterImage; previewUrl: string }> {
  const previewUrl = URL.createObjectURL(file);
  const image = await loadOrientedImage(file, previewUrl);
  const scale = Math.min(1, MAX_EDGE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    URL.revokeObjectURL(previewUrl);
    throw new Error("Canvas is not available in this browser.");
  }
  context.drawImage(image, 0, 0, width, height);
  if ("close" in image && typeof image.close === "function") {
    image.close();
  }
  const imageData = context.getImageData(0, 0, width, height);
  return {
    raster: { width, height, data: imageData.data },
    previewUrl,
  };
}

export function rasterToThumbnail(raster: RasterImage, maxEdge = 160): string {
  const scale = Math.min(1, maxEdge / Math.max(raster.width, raster.height));
  const width = Math.max(1, Math.round(raster.width * scale));
  const height = Math.max(1, Math.round(raster.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    return "";
  }
  const source = document.createElement("canvas");
  source.width = raster.width;
  source.height = raster.height;
  const sourceContext = source.getContext("2d");
  if (!sourceContext) {
    return "";
  }
  const imageData = sourceContext.createImageData(raster.width, raster.height);
  imageData.data.set(raster.data);
  sourceContext.putImageData(imageData, 0, 0);
  context.drawImage(source, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

async function loadOrientedImage(
  file: File,
  previewUrl: string,
): Promise<HTMLImageElement | ImageBitmap> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // Fall back to HTMLImageElement decoding below.
    }
  }
  return loadImage(previewUrl);
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not decode that image."));
    image.src = url;
  });
}
