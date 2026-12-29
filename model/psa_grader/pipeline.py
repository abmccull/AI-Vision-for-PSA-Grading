"""End-to-end heuristic estimate for a card photo on disk."""

from __future__ import annotations

from dataclasses import asdict, dataclass
from pathlib import Path

from psa_grader.centering import measure_centering
from psa_grader.grades import GRADE_LABELS, combine_subgrades, map_numeric_grade
from psa_grader.preprocess import load_rgb_image
from psa_grader.quality import assess_quality
from psa_grader.wear import measure_wear


@dataclass
class GradeEstimate:
    grade: int | str
    label: str
    confidence: float
    notes: list[str]
    quality: dict
    centering: dict
    wear: dict


def estimate_from_path(path: str | Path) -> GradeEstimate:
    image = load_rgb_image(path)
    quality = assess_quality(image)
    centering = measure_centering(image)
    wear = measure_wear(image, centering)
    numeric = combine_subgrades(
        [float(centering.score), float(wear.corners), float(wear.edges), float(wear.surface)]
    )
    grade = map_numeric_grade(numeric)
    confidence = round(min(0.92, max(0.18, quality.score * (0.95 if quality.ok else 0.55))), 2)
    label = "Below 7 (estimate)" if grade == "below_7" else GRADE_LABELS[int(grade)]
    notes = [
        "This is an unofficial computer-vision estimate, not a PSA grade.",
        (
            "Centering measured at "
            f"{round(centering.horizontal_ratio * 100)}/"
            f"{round((1 - centering.horizontal_ratio) * 100)} "
            "left/right and "
            f"{round(centering.vertical_ratio * 100)}/"
            f"{round((1 - centering.vertical_ratio) * 100)} "
            "top/bottom."
        ),
    ]
    if not quality.ok:
        notes.append("Image-quality checks failed, so the estimate is less reliable.")
    return GradeEstimate(
        grade=grade,
        label=label,
        confidence=confidence,
        notes=notes,
        quality={
            "ok": quality.ok,
            "score": quality.score,
            "issues": [asdict(issue) for issue in quality.issues],
            "blur_variance": quality.blur_variance,
            "mean_luma": quality.mean_luma,
        },
        centering=asdict(centering),
        wear=asdict(wear),
    )
