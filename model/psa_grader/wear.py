"""Corner, edge, and surface wear heuristics."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from PIL import Image

from psa_grader.centering import CenteringReport
from psa_grader.preprocess import raster_luma


@dataclass
class WearReport:
    corners: int
    edges: int
    surface: int
    corner_whitening: float
    edge_whitening: float
    surface_defect_ratio: float


def _whitening_ratio(rgb: np.ndarray) -> float:
    if rgb.size == 0:
        return 0.0
    luma = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
    chroma = rgb.max(axis=2) - rgb.min(axis=2)
    median_luma = float(np.median(luma))
    median_chroma = float(np.median(chroma))
    brighter_chip = (luma >= median_luma + 18) & (chroma <= median_chroma + 6)
    pale_fray = (luma >= 228) & (chroma <= 24) & (luma >= median_luma + 8)
    return float((brighter_chip | pale_fray).mean())


def _wear_score(whitening: float) -> int:
    if whitening <= 0.02:
        return 10
    if whitening <= 0.05:
        return 9
    if whitening <= 0.10:
        return 8
    if whitening <= 0.18:
        return 7
    if whitening <= 0.28:
        return 6
    return 5


def _surface_score(ratio: float) -> int:
    if ratio <= 0.01:
        return 10
    if ratio <= 0.025:
        return 9
    if ratio <= 0.05:
        return 8
    if ratio <= 0.09:
        return 7
    if ratio <= 0.14:
        return 6
    return 5


def measure_wear(image: Image.Image, centering: CenteringReport) -> WearReport:
    rgb = np.asarray(image.convert("RGB"), dtype=np.float32)
    x, y, width, height = centering.card_box
    card = rgb[y : y + height, x : x + width]
    corner = max(6, int(min(width, height) * 0.08))
    corners = [
        card[:corner, :corner],
        card[:corner, -corner:],
        card[-corner:, :corner],
        card[-corner:, -corner:],
    ]
    edge = max(4, int(min(width, height) * 0.035))
    edges = [
        card[:edge, edge:-edge],
        card[-edge:, edge:-edge],
        card[edge:-edge, :edge],
        card[edge:-edge, -edge:],
    ]
    corner_whitening = float(np.mean([_whitening_ratio(region) for region in corners]))
    edge_whitening = float(np.mean([_whitening_ratio(region) for region in edges]))

    luma = raster_luma(image)
    inner = luma[
        y + centering.top : y + height - centering.bottom,
        x + centering.left : x + width - centering.right,
    ]
    if inner.shape[0] < 3 or inner.shape[1] < 3:
        defect_ratio = 0.0
    else:
        dx = np.abs(np.diff(inner, axis=1))
        dy = np.abs(np.diff(inner, axis=0))
        defect_ratio = float(((dx[:-1, :] + dy[:, :-1]) > 70).mean())

    return WearReport(
        corners=_wear_score(corner_whitening),
        edges=_wear_score(edge_whitening),
        surface=_surface_score(defect_ratio),
        corner_whitening=corner_whitening,
        edge_whitening=edge_whitening,
        surface_defect_ratio=defect_ratio,
    )
