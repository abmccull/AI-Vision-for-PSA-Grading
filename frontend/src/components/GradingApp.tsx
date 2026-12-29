"use client";

import { useCallback, useEffect, useState } from "react";
import { CardUploader } from "@/components/CardUploader";
import { GradeResult } from "@/components/GradeResult";
import { HistoryPanel } from "@/components/HistoryPanel";
import { estimateGrade } from "@/lib/grading/estimate";
import { validateFileMeta } from "@/lib/grading/quality";
import type { GradeEstimate } from "@/lib/grading/types";
import { fileToRaster, rasterToThumbnail } from "@/lib/image";
import {
  HISTORY_STORAGE_KEY,
  parseHistory,
  prependHistory,
  serializeHistory,
  type HistoryEntry,
} from "@/lib/history";

export function GradingApp() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<GradeEstimate | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    setHistory(parseHistory(window.localStorage.getItem(HISTORY_STORAGE_KEY)));
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const persistHistory = useCallback((entries: HistoryEntry[]) => {
    setHistory(entries);
    window.localStorage.setItem(HISTORY_STORAGE_KEY, serializeHistory(entries));
  }, []);

  const handleFile = useCallback(
    async (file: File) => {
      const metaIssues = validateFileMeta(file);
      if (metaIssues.length > 0) {
        setError(metaIssues.map((issue) => issue.message).join(" "));
        return;
      }

      setBusy(true);
      setError(null);
      try {
        const { raster, previewUrl: nextPreview } = await fileToRaster(file);
        const nextEstimate = estimateGrade(raster);
        setPreviewUrl((current) => {
          if (current) {
            URL.revokeObjectURL(current);
          }
          return nextPreview;
        });
        setFileName(file.name);
        setEstimate(nextEstimate);
        persistHistory(
          prependHistory(history, {
            id: `${file.name}-${Date.now()}`,
            createdAt: new Date().toISOString(),
            fileName: file.name,
            grade: nextEstimate.grade,
            label: nextEstimate.label,
            confidence: nextEstimate.confidence,
            thumbnailDataUrl: rasterToThumbnail(raster),
          }),
        );
      } catch (caught) {
        const message = caught instanceof Error ? caught.message : "Could not analyze that photo.";
        setError(message);
      } finally {
        setBusy(false);
      }
    },
    [history, persistHistory],
  );

  const handleReject = useCallback((message: string) => {
    setError(message);
  }, []);

  const handleClearHistory = useCallback(() => {
    persistHistory([]);
  }, [persistHistory]);

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col gap-8 px-4 py-8">
      <header>
        <p className="text-sm uppercase tracking-[0.2em] text-accent">Sports card condition</p>
        <h1 className="mt-2 font-serif text-4xl md:text-5xl">Unofficial PSA-style estimator</h1>
        <p className="mt-3 max-w-2xl text-stone-700">
          Upload a photo to measure centering and look for corner, edge, and surface wear. Results are
          educational estimates. They are not PSA grades and they are not a substitute for professional grading.
        </p>
      </header>

      <main id="main" className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <div className="space-y-6">
          <CardUploader disabled={busy} onFile={handleFile} onReject={handleReject} />
          <div aria-live="polite" className="min-h-6 text-sm">
            {busy ? <p>Analyzing photo…</p> : null}
            {error ? (
              <p role="alert" className="text-accent">
                {error}
              </p>
            ) : null}
          </div>
          {estimate && previewUrl ? (
            <GradeResult estimate={estimate} previewUrl={previewUrl} fileName={fileName} />
          ) : (
            <section className="rounded-2xl border border-stone-300 bg-card p-5 text-sm text-stone-700">
              <h2 className="font-serif text-xl text-ink">How to photograph a card</h2>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                <li>Fill the frame with one card in portrait orientation.</li>
                <li>Use even light and avoid glare on the surface.</li>
                <li>Keep the camera parallel to the card so borders are measurable.</li>
              </ul>
            </section>
          )}
        </div>
        <HistoryPanel entries={history} onClear={handleClearHistory} />
      </main>
    </div>
  );
}
