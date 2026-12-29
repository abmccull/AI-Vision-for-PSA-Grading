"""Grade mapping used by the heuristic estimator and training labels."""

from __future__ import annotations

from typing import Literal

EstimatedGrade = Literal[7, 8, 9, 10] | Literal["below_7"]

GRADE_LABELS: dict[int, str] = {
    10: "Gem Mint (estimate)",
    9: "Mint (estimate)",
    8: "Near Mint-Mint (estimate)",
    7: "Near Mint (estimate)",
}

TRAINING_GRADES: tuple[int, ...] = (7, 8, 9, 10)


def map_numeric_grade(score: float) -> EstimatedGrade:
    if score >= 9.5:
        return 10
    if score >= 8.5:
        return 9
    if score >= 7.5:
        return 8
    if score >= 6.5:
        return 7
    return "below_7"


def combine_subgrades(scores: list[float]) -> float:
    if not scores:
        return 0.0
    worst = min(scores)
    average = sum(scores) / len(scores)
    return min(average, worst + 0.75)


def centering_score_from_ratio(ratio: float) -> int:
    worse = min(ratio, 1.0 - ratio)
    if worse >= 0.45:
        return 10
    if worse >= 0.40:
        return 9
    if worse >= 0.35:
        return 8
    if worse >= 0.30:
        return 7
    if worse >= 0.25:
        return 6
    if worse >= 0.20:
        return 5
    return 4


def encode_training_label(grade: int) -> int:
    if grade not in TRAINING_GRADES:
        raise ValueError(f"Training labels must be one of {TRAINING_GRADES}, got {grade}.")
    return TRAINING_GRADES.index(grade)


def decode_training_label(index: int) -> int:
    if index < 0 or index >= len(TRAINING_GRADES):
        raise ValueError(f"Class index {index} is outside the training label set.")
    return TRAINING_GRADES[index]
