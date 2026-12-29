import { describe, expect, it } from "vitest";
import { HISTORY_LIMIT, parseHistory, prependHistory, serializeHistory, type HistoryEntry } from "./history";

function entry(id: string): HistoryEntry {
  return {
    id,
    createdAt: "2026-12-29T00:00:00.000Z",
    fileName: `${id}.jpg`,
    grade: 9,
    label: "Mint (estimate)",
    confidence: 0.7,
    thumbnailDataUrl: "data:image/jpeg;base64,abc",
  };
}

describe("history", () => {
  it("returns an empty list for missing or invalid storage", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("not-json")).toEqual([]);
    expect(parseHistory("{}")).toEqual([]);
  });

  it("round-trips valid entries and ignores malformed ones", () => {
    const raw = serializeHistory([entry("a")]);
    expect(parseHistory(raw)).toHaveLength(1);
    expect(parseHistory(JSON.stringify([{ id: 1 }]))).toEqual([]);
  });

  it("prepends newest first and enforces the history cap", () => {
    const existing = Array.from({ length: HISTORY_LIMIT }, (_, index) => entry(String(index)));
    const next = prependHistory(existing, entry("new"));
    expect(next[0]?.id).toBe("new");
    expect(next).toHaveLength(HISTORY_LIMIT);
  });
});
