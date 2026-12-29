import type { EstimatedGrade } from "./grading/types";

export interface HistoryEntry {
  id: string;
  createdAt: string;
  fileName: string;
  grade: EstimatedGrade;
  label: string;
  confidence: number;
  thumbnailDataUrl: string;
}

export const HISTORY_STORAGE_KEY = "psa-grade-history-v1";
export const HISTORY_LIMIT = 20;

export function parseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isHistoryEntry).slice(0, HISTORY_LIMIT);
  } catch {
    return [];
  }
}

export function serializeHistory(entries: HistoryEntry[]): string {
  return JSON.stringify(entries.slice(0, HISTORY_LIMIT));
}

export function prependHistory(entries: HistoryEntry[], next: HistoryEntry): HistoryEntry[] {
  return [next, ...entries.filter((entry) => entry.id !== next.id)].slice(0, HISTORY_LIMIT);
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === "string" &&
    typeof entry.createdAt === "string" &&
    typeof entry.fileName === "string" &&
    (entry.grade === 7 ||
      entry.grade === 8 ||
      entry.grade === 9 ||
      entry.grade === 10 ||
      entry.grade === "below_7") &&
    typeof entry.label === "string" &&
    typeof entry.confidence === "number" &&
    typeof entry.thumbnailDataUrl === "string"
  );
}
