"""Train an EfficientNetB0 classifier on labeled card photos.

This script does not download a dataset. Provide photos under model/data/<grade>/.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

from psa_grader.dataset import collect_labeled_images, expected_layout
from psa_grader.grades import TRAINING_GRADES, encode_training_label
from psa_grader.preprocess import image_to_batch, load_rgb_image, resize_for_model


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", default="data", help="Directory of grade-labeled photos")
    parser.add_argument("--epochs", type=int, default=8)
    parser.add_argument("--output", default="artifacts/efficientnetb0.keras")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    samples = collect_labeled_images(args.data_dir)
    if len(samples) < 8:
        print(expected_layout(), file=sys.stderr)
        print(
            f"Need at least 8 labeled images before training; found {len(samples)}.",
            file=sys.stderr,
        )
        return 1

    try:
        import tensorflow as tf
    except ImportError:
        print(
            "Install model/requirements.txt to train. TensorFlow is not installed.",
            file=sys.stderr,
        )
        return 1

    images = []
    labels = []
    for path, grade in samples:
        image = resize_for_model(load_rgb_image(path))
        images.append(image_to_batch(image)[0])
        labels.append(encode_training_label(grade))

    x_train = tf.convert_to_tensor(images)
    y_train = tf.keras.utils.to_categorical(labels, num_classes=len(TRAINING_GRADES))

    base = tf.keras.applications.EfficientNetB0(
        include_top=False,
        weights="imagenet",
        input_shape=(224, 224, 3),
        pooling="avg",
    )
    base.trainable = False
    inputs = tf.keras.Input(shape=(224, 224, 3))
    x = tf.keras.applications.efficientnet.preprocess_input(inputs * 255.0)
    x = base(x, training=False)
    outputs = tf.keras.layers.Dense(len(TRAINING_GRADES), activation="softmax")(x)
    model = tf.keras.Model(inputs, outputs)
    model.compile(optimizer="adam", loss="categorical_crossentropy", metrics=["accuracy"])
    model.fit(x_train, y_train, epochs=args.epochs, batch_size=8, verbose=1)

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    model.save(output)
    print(f"Wrote {output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
