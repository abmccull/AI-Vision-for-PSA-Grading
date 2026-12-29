"""Image loading and normalization for training and heuristic analysis."""

from __future__ import annotations

from pathlib import Path

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

TARGET_SIZE = (224, 224)
MAX_PIXELS = 20_000_000
ALLOWED_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}


class ImageLoadError(ValueError):
    """Raised when an input file cannot be used as a card photo."""


def load_rgb_image(path: str | Path) -> Image.Image:
    file_path = Path(path)
    if file_path.suffix.lower() not in ALLOWED_SUFFIXES:
        raise ImageLoadError(f"Unsupported image type: {file_path.suffix}")
    try:
        with Image.open(file_path) as image:
            image.load()
            oriented = ImageOps.exif_transpose(image) or image
            rgb = oriented.convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise ImageLoadError(f"Could not decode image: {file_path}") from exc

    if rgb.width * rgb.height > MAX_PIXELS:
        raise ImageLoadError("Image resolution exceeds the 20 megapixel limit.")
    return rgb


def resize_for_model(image: Image.Image, size: tuple[int, int] = TARGET_SIZE) -> Image.Image:
    return image.resize(size, Image.Resampling.BILINEAR)


def image_to_batch(image: Image.Image) -> np.ndarray:
    array = np.asarray(image, dtype=np.float32) / 255.0
    return np.expand_dims(array, axis=0)


def raster_luma(image: Image.Image) -> np.ndarray:
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32)
    return 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
