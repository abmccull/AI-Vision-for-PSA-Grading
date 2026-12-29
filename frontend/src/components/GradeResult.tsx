import { formatGrade, formatRatio } from "@/lib/grading/estimate";
import type { GradeEstimate } from "@/lib/grading/types";

interface GradeResultProps {
  estimate: GradeEstimate;
  previewUrl: string;
  fileName: string;
}

export function GradeResult({ estimate, previewUrl, fileName }: GradeResultProps) {
  return (
    <section aria-labelledby="result-heading" className="rounded-2xl border border-stone-300 bg-card p-5 shadow-sm">
      <div className="flex flex-col gap-5 md:flex-row">
        {/* Preview is a local object URL, so a plain img avoids the Next optimizer. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewUrl}
          alt={`Uploaded photo of ${fileName}`}
          className="h-64 w-full rounded-xl object-contain bg-stone-200 md:w-48"
        />
        <div className="flex-1">
          <p className="text-sm uppercase tracking-wide text-stone-600">Unofficial estimate</p>
          <h2 id="result-heading" className="font-serif text-4xl text-ink">
            Estimate {formatGrade(estimate.grade)}
          </h2>
          <p className="mt-1 text-lg">{estimate.label}</p>
          <p className="mt-2 text-sm text-stone-700">
            Confidence {Math.round(estimate.confidence * 100)}% based on photo quality, not on a certified accuracy rate.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Centering" value={String(estimate.centering.score)} detail={`${formatRatio(estimate.centering.horizontalRatio)} · ${formatRatio(estimate.centering.verticalRatio)}`} />
        <Metric label="Corners" value={String(estimate.wear.corners)} detail="Whitening heuristic" />
        <Metric label="Edges" value={String(estimate.wear.edges)} detail="Border wear heuristic" />
        <Metric label="Surface" value={String(estimate.wear.surface)} detail="Scratch / print heuristic" />
      </dl>

      {estimate.quality.issues.length > 0 ? (
        <div className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4" role="status">
          <h3 className="font-semibold">Photo quality notes</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {estimate.quality.issues.map((issue) => (
              <li key={issue.code}>{issue.message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <ul className="mt-5 space-y-2 text-sm text-stone-700">
        {estimate.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </section>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <div className="rounded-xl bg-paper p-3">
      <dt className="text-xs uppercase tracking-wide text-stone-600">{label}</dt>
      <dd className="font-serif text-2xl">{value}</dd>
      <dd className="text-xs text-stone-600">{detail}</dd>
    </div>
  );
}
