from pathlib import Path

from psa_grader.centering import measure_centering
from psa_grader.dataset import collect_labeled_images
from psa_grader.pipeline import estimate_from_path
from psa_grader.preprocess import load_rgb_image
from psa_grader.wear import measure_wear

from tests.conftest import make_card_image


def test_centering_detects_balanced_borders(card_photo: Path) -> None:
    report = measure_centering(load_rgb_image(card_photo))
    assert 0.35 < report.horizontal_ratio < 0.65
    assert report.score >= 7


def test_cropped_card_keeps_outer_border(tmp_path: Path) -> None:
    report = measure_centering(
        load_rgb_image(
            make_card_image(tmp_path / "cropped.jpg", margin=0, left_border=54, right_border=12)
        )
    )
    assert report.card_box[0] < 8
    assert report.horizontal_ratio > 0.7
    assert report.score <= 6


def test_off_center_card_shifts_horizontal_ratio(tmp_path: Path) -> None:
    balanced = measure_centering(load_rgb_image(make_card_image(tmp_path / "balanced.jpg")))
    shifted = measure_centering(
        load_rgb_image(make_card_image(tmp_path / "shifted.jpg", left_border=54, right_border=12))
    )
    assert shifted.horizontal_ratio > balanced.horizontal_ratio


def test_corner_wear_increases_whitening(tmp_path: Path) -> None:
    clean_image = load_rgb_image(make_card_image(tmp_path / "clean.jpg"))
    worn_image = load_rgb_image(make_card_image(tmp_path / "worn.jpg", corner_wear=True))
    clean = measure_wear(clean_image, measure_centering(clean_image))
    worn = measure_wear(worn_image, measure_centering(worn_image))
    assert worn.corner_whitening > clean.corner_whitening


def test_pipeline_returns_unofficial_estimate(card_photo: Path) -> None:
    estimate = estimate_from_path(card_photo)
    assert estimate.grade in {7, 8, 9, 10, "below_7"}
    assert "unofficial" in estimate.notes[0].lower()
    assert 0.18 <= estimate.confidence <= 0.92


def test_collect_labeled_images(tmp_path: Path) -> None:
    grade_dir = tmp_path / "9"
    grade_dir.mkdir()
    make_card_image(grade_dir / "a.jpg")
    (tmp_path / "8").mkdir()
    samples = collect_labeled_images(tmp_path)
    assert len(samples) == 1
    assert samples[0][1] == 9
