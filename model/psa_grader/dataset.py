"""Dataset layout helpers for optional EfficientNet training."""

from __future__ import annotations

from pathlib import Path

from psa_grader.grades import TRAINING_GRADES
from psa_grader.preprocess import ALLOWED_SUFFIXES


def expected_layout() -> str:
    grades = ", ".join(str(grade) for grade in TRAINING_GRADES)
    return (
        "Place labeled photos under model/data/<grade>/ where <grade> is one of "
        f"{grades}. Example: model/data/9/card-front.jpg"
    )


def collect_labeled_images(data_dir: str | Path) -> list[tuple[Path, int]]:
    root = Path(data_dir)
    samples: list[tuple[Path, int]] = []
    if not root.exists():
        return samples
    for grade in TRAINING_GRADES:
        grade_dir = root / str(grade)
        if not grade_dir.is_dir():
            continue
        for path in sorted(grade_dir.iterdir()):
            if path.suffix.lower() in ALLOWED_SUFFIXES:
                samples.append((path, grade))
    return samples
