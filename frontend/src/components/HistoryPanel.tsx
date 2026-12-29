import { formatGrade } from "@/lib/grading/estimate";
import type { HistoryEntry } from "@/lib/history";

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onClear: () => void;
}

export function HistoryPanel({ entries, onClear }: HistoryPanelProps) {
  return (
    <section aria-labelledby="history-heading" className="rounded-2xl border border-stone-300 bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="history-heading" className="font-serif text-2xl">
          Recent estimates
        </h2>
        {entries.length > 0 ? (
          <button
            type="button"
            onClick={onClear}
            className="rounded-md border border-stone-400 px-3 py-1.5 text-sm hover:bg-paper"
          >
            Clear history
          </button>
        ) : null}
      </div>
      {entries.length === 0 ? (
        <p className="mt-3 text-sm text-stone-700">Estimates stay in this browser only. Nothing is uploaded to a server.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-3 rounded-xl bg-paper p-2">
              {entry.thumbnailDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={entry.thumbnailDataUrl} alt="" className="h-14 w-10 rounded object-cover" />
              ) : (
                <div className="h-14 w-10 rounded bg-stone-300" aria-hidden="true" />
              )}
              <div>
                <p className="font-medium">
                  {formatGrade(entry.grade)} · {entry.fileName}
                </p>
                <p className="text-xs text-stone-600">
                  {new Date(entry.createdAt).toLocaleString()} · confidence {Math.round(entry.confidence * 100)}%
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
