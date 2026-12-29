from pathlib import Path

import pytest
from PIL import Image
from psa_grader.preprocess import ImageLoadError, image_to_batch, load_rgb_image, resize_for_model

from tests.conftest import make_card_image


def test_load_rgb_image_reads_jpeg(card_photo: Path) -> None:
    image = load_rgb_image(card_photo)
    assert image.mode == "RGB"
    assert image.size == (500, 700)


def test_load_rgb_image_rejects_unknown_suffix(tmp_path: Path) -> None:
    path = tmp_path / "notes.txt"
    path.write_text("not an image", encoding="utf-8")
    with pytest.raises(ImageLoadError):
        load_rgb_image(path)


def test_resize_and_batch_shapes(card_photo: Path) -> None:
    image = resize_for_model(load_rgb_image(card_photo))
    batch = image_to_batch(image)
    assert image.size == (224, 224)
    assert batch.shape == (1, 224, 224, 3)
    assert float(batch.max()) <= 1.0


def test_load_rejects_corrupt_file(tmp_path: Path) -> None:
    path = tmp_path / "broken.jpg"
    path.write_bytes(b"not-a-jpeg")
    with pytest.raises(ImageLoadError):
        load_rgb_image(path)


def test_tiny_png_round_trip(tmp_path: Path) -> None:
    path = tmp_path / "tiny.png"
    Image.new("RGB", (32, 48), (10, 20, 30)).save(path)
    assert load_rgb_image(path).size == (32, 48)
    make_card_image(tmp_path / "again.jpg")


def test_load_rgb_image_applies_exif_orientation(tmp_path: Path) -> None:
    source = tmp_path / "portrait.jpg"
    make_card_image(source, size=(500, 700))
    sideways = Image.open(source).transpose(Image.Transpose.ROTATE_270)
    exif = sideways.getexif()
    exif[274] = 6
    path = tmp_path / "exif.jpg"
    sideways.save(path, exif=exif)
    loaded = load_rgb_image(path)
    assert loaded.size == (500, 700)
