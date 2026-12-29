"""Border and centering measurements for a single card photo."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
from PIL import Image

from psa_grader.grades import centering_score_from_ratio
from psa_grader.preprocess import raster_luma


@dataclass
class CenteringReport:
    left: int
    right: int
    top: int
    bottom: int
    horizontal_ratio: float
    vertical_ratio: float
    score: int
    card_box: tuple[int, int, int, int]


def _first_change(values: np.ndarray, threshold: float, from_start: bool) -> int:
    if values.size == 0:
        return 0
    if from_start:
        baseline = float(values[0])
        for index, value in enumerate(values):
            if abs(float(value) - baseline) >= threshold:
                return index
        return 0
    baseline = float(values[-1])
    for index in range(values.size - 1, -1, -1):
        if abs(float(values[index]) - baseline) >= threshold:
            return index
    return int(values.size - 1)


def _next_change(values: np.ndarray, start: int, end: int, threshold: float) -> int | None:
    if values.size == 0:
        return None
    baseline = float(values[start])
    step = 1 if start <= end else -1
    index = start + step
    while (step > 0 and index <= end) or (step < 0 and index >= end):
        if abs(float(values[index]) - baseline) >= threshold:
            return index
        index += step
    return None


def _resolve_card_edge(values: np.ndarray, from_start: bool, threshold: float) -> int:
    length = int(values.size)
    outer = _first_change(values, threshold, from_start)
    inset = outer if from_start else length - 1 - outer
    if inset <= max(2, int(length * 0.02)):
        return 0 if from_start else length - 1

    limit = max(1, int(length * 0.35))
    inner_end = min(length - 1, outer + limit) if from_start else max(0, outer - limit)
    inner = _next_change(values, outer, inner_end, threshold)
    if inner is None:
        return 0 if from_start else length - 1
    if abs(inner - outer) < max(2, int(length * 0.015)):
        return 0 if from_start else length - 1
    return outer


def detect_card_box(luma: np.ndarray) -> tuple[int, int, int, int]:
    col_means = luma.mean(axis=0)
    row_means = luma.mean(axis=1)
    left = _resolve_card_edge(col_means, True, 18.0)
    right = _resolve_card_edge(col_means, False, 18.0)
    top = _resolve_card_edge(row_means, True, 18.0)
    bottom = _resolve_card_edge(row_means, False, 18.0)
    width = max(2, right - left + 1)
    height = max(2, bottom - top + 1)
    return left, top, width, height


def _inner_margin(profile: np.ndarray, from_start: bool) -> int:
    limit = max(1, int(profile.size * 0.35))
    if from_start:
        baseline = float(profile[0])
        for step in range(1, limit):
            if abs(float(profile[step]) - baseline) >= 22.0:
                return step
        return max(1, int(profile.size * 0.06))
    baseline = float(profile[-1])
    for step in range(1, limit):
        if abs(float(profile[-1 - step]) - baseline) >= 22.0:
            return step
    return max(1, int(profile.size * 0.06))


def measure_centering(image: Image.Image) -> CenteringReport:
    luma = raster_luma(image)
    left_box, top_box, width, height = detect_card_box(luma)
    card = luma[top_box : top_box + height, left_box : left_box + width]
    col_means = card.mean(axis=0)
    row_means = card.mean(axis=1)
    left = _inner_margin(col_means, True)
    right = _inner_margin(col_means, False)
    top = _inner_margin(row_means, True)
    bottom = _inner_margin(row_means, False)
    horizontal_ratio = left / (left + right) if (left + right) else 0.5
    vertical_ratio = top / (top + bottom) if (top + bottom) else 0.5
    score = min(
        centering_score_from_ratio(horizontal_ratio),
        centering_score_from_ratio(vertical_ratio),
    )
    return CenteringReport(
        left=left,
        right=right,
        top=top,
        bottom=bottom,
        horizontal_ratio=horizontal_ratio,
        vertical_ratio=vertical_ratio,
        score=score,
        card_box=(left_box, top_box, width, height),
    )
