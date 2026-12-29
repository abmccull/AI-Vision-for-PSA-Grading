from __future__ import annotations

from pathlib import Path

import pytest
from PIL import Image, ImageDraw, ImageFilter


def make_card_image(
    path: Path,
    *,
    size: tuple[int, int] = (500, 700),
    left_border: int = 30,
    right_border: int = 30,
    top_border: int = 34,
    bottom_border: int = 34,
    margin: int = 24,
    corner_wear: bool = False,
    blur: bool = False,
) -> Path:
    image = Image.new("RGB", size, (36, 40, 44))
    draw = ImageDraw.Draw(image)
    card = (margin, margin, size[0] - margin, size[1] - margin)
    draw.rectangle(card, fill=(232, 224, 206))
    inner = (
        card[0] + left_border,
        card[1] + top_border,
        card[2] - right_border,
        card[3] - bottom_border,
    )
    draw.rectangle(inner, fill=(48, 86, 140))
    if corner_wear:
        draw.rectangle((card[0], card[1], card[0] + 22, card[1] + 22), fill=(245, 245, 245))
        draw.rectangle((card[2] - 22, card[1], card[2], card[1] + 22), fill=(245, 245, 245))
    if blur:
        image = image.filter(ImageFilter.BoxBlur(4))
    image.save(path)
    return path


@pytest.fixture
def card_photo(tmp_path: Path) -> Path:
    return make_card_image(tmp_path / "card.jpg")
