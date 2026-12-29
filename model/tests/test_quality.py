from pathlib import Path

from psa_grader.preprocess import load_rgb_image
from psa_grader.quality import assess_quality

from tests.conftest import make_card_image


def test_quality_accepts_sharp_portrait_card(card_photo: Path) -> None:
    report = assess_quality(load_rgb_image(card_photo))
    assert report.ok
    assert report.issues == []
    assert report.score > 0.4


def test_quality_flags_small_and_landscape(tmp_path: Path) -> None:
    small = assess_quality(load_rgb_image(make_card_image(tmp_path / "small.jpg", size=(200, 280))))
    landscape = assess_quality(
        load_rgb_image(make_card_image(tmp_path / "wide.jpg", size=(700, 500)))
    )
    assert any(issue.code == "too_small" for issue in small.issues)
    assert any(issue.code == "bad_aspect" for issue in landscape.issues)


def test_blur_lowers_laplacian_variance(tmp_path: Path) -> None:
    sharp = assess_quality(load_rgb_image(make_card_image(tmp_path / "sharp.jpg")))
    blurry = assess_quality(load_rgb_image(make_card_image(tmp_path / "blur.jpg", blur=True)))
    assert blurry.blur_variance < sharp.blur_variance
