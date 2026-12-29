"use client";

import { useCallback, useId } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import { ACCEPTED_MIME_TYPES, MAX_FILE_BYTES } from "@/lib/grading/quality";

interface CardUploaderProps {
  disabled?: boolean;
  onFile: (file: File) => void;
  onReject: (message: string) => void;
}

export function CardUploader({ disabled = false, onFile, onReject }: CardUploaderProps) {
  const labelId = useId();

  const onDrop = useCallback(
    (accepted: File[], rejected: FileRejection[]) => {
      if (rejected.length > 0) {
        onReject("Use a JPEG, PNG, or WebP image under 12 MB.");
        return;
      }
      const file = accepted[0];
      if (file) {
        onFile(file);
      }
    },
    [onFile, onReject],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled,
    maxSize: MAX_FILE_BYTES,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
    },
  });

  return (
    <div
      {...getRootProps()}
      className={`rounded-2xl border-2 border-dashed p-8 text-center transition ${
        isDragActive ? "border-accent bg-orange-50" : "border-stone-400 bg-card"
      } ${disabled ? "opacity-60" : "cursor-pointer hover:border-accent"}`}
    >
      <input {...getInputProps()} aria-labelledby={labelId} />
      <p id={labelId} className="font-serif text-2xl">
        {isDragActive ? "Drop the card photo" : "Drop a card photo, or press Enter to browse"}
      </p>
      <p className="mt-2 text-sm text-stone-700">
        JPEG, PNG, or WebP. Portrait framing with the full border visible works best.
      </p>
      <p className="mt-1 text-xs text-stone-600">Accepted types: {ACCEPTED_MIME_TYPES.join(", ")}</p>
    </div>
  );
}
