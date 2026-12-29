"""Photo-quality checks shared by the CLI estimator."""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from PIL import Image

from psa_grader.preprocess import raster_luma

MIN_SHORT_EDGE = 480
MIN_ASPECT = 0.52
MAX_ASPECT = 0.92
MIN_LUMA = 38.0
MAX_LUMA = 226.0
MIN_BLUR_VARIANCE = 18.0


@dataclass
class QualityIssue:
    code: str
    message: str


@dataclass
class QualityReport:
    ok: bool
    score: float
    issues: list[QualityIssue] = field(default_factory=list)
    blur_variance: float = 0.0
    mean_luma: float = 0.0


def laplacian_variance(luma: np.ndarray) -> float:
    if luma.shape[0] < 3 or luma.shape[1] < 3:
        return 0.0
    center = luma[1:-1, 1:-1]
    lap = (
        -4.0 * center
        + luma[1:-1, :-2]
        + luma[1:-1, 2:]
        + luma[:-2, 1:-1]
        + luma[2:, 1:-1]
    )
    return float(lap.var())


def assess_quality(image: Image.Image) -> QualityReport:
    issues: list[QualityIssue] = []
    short_edge = min(image.width, image.height)
    aspect = image.width / image.height
    luma = raster_luma(image)
    blur = laplacian_variance(luma)
    mean_luma = float(luma.mean())

    if short_edge < MIN_SHORT_EDGE:
        issues.append(
            QualityIssue(
                "too_small",
                f"Photo is too small ({image.width}x{image.height}).",
            )
        )
    if aspect < MIN_ASPECT or aspect > MAX_ASPECT:
        issues.append(QualityIssue("bad_aspect", "Frame the card in portrait orientation."))
    if mean_luma < MIN_LUMA:
        issues.append(QualityIssue("too_dark", "The photo is too dark."))
    if mean_luma > MAX_LUMA:
        issues.append(QualityIssue("too_bright", "The photo is washed out."))
    if blur < MIN_BLUR_VARIANCE:
        issues.append(QualityIssue("blurry", "The photo looks soft or out of focus."))

    size_score = min(1.0, short_edge / 900.0)
    blur_score = min(1.0, blur / 80.0)
    exposure_score = 1.0 - min(1.0, abs(mean_luma - 128.0) / 128.0)
    aspect_score = 1.0 if MIN_ASPECT <= aspect <= MAX_ASPECT else 0.35
    score = max(
        0.0,
        min(1.0, 0.3 * size_score + 0.35 * blur_score + 0.2 * exposure_score + 0.15 * aspect_score),
    )
    return QualityReport(
        ok=not issues,
        score=score,
        issues=issues,
        blur_variance=blur,
        mean_luma=mean_luma,
    )
