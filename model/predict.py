"""CLI for the heuristic estimator. Trained-model inference is optional."""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict

from psa_grader.pipeline import estimate_from_path
from psa_grader.preprocess import ImageLoadError


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image", help="Path to a card photo")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    try:
        estimate = estimate_from_path(args.image)
    except ImageLoadError as exc:
        print(str(exc), file=sys.stderr)
        return 1
    print(json.dumps(asdict(estimate), indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
