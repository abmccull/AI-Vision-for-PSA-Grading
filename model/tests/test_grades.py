import pytest
from psa_grader.grades import (
    combine_subgrades,
    decode_training_label,
    encode_training_label,
    map_numeric_grade,
)


def test_map_numeric_grade_bands() -> None:
    assert map_numeric_grade(9.7) == 10
    assert map_numeric_grade(8.6) == 9
    assert map_numeric_grade(7.6) == 8
    assert map_numeric_grade(6.6) == 7
    assert map_numeric_grade(6.2) == "below_7"


def test_combine_subgrades_caps_on_worst_attribute() -> None:
    assert combine_subgrades([10, 10, 10, 7]) < 8
    assert combine_subgrades([9, 9, 9, 9]) == 9
    assert combine_subgrades([]) == 0.0


def test_training_label_round_trip() -> None:
    for grade in (7, 8, 9, 10):
        assert decode_training_label(encode_training_label(grade)) == grade


def test_training_label_rejects_unknown_grade() -> None:
    with pytest.raises(ValueError):
        encode_training_label(6)
