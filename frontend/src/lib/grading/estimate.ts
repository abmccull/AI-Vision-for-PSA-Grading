import { measureCentering } from "./centering";
import { assessQuality } from "./quality";
import type { EstimatedGrade, GradeEstimate, RasterImage } from "./types";
import { PSA_GRADE_LABELS } from "./types";
import { measureWear } from "./wear";

export function mapNumericGrade(score: number): EstimatedGrade {
  if (score >= 9.5) return 10;
  if (score >= 8.5) return 9;
  if (score >= 7.5) return 8;
  if (score >= 6.5) return 7;
  return "below_7";
}

export function combineSubgrades(scores: number[]): number {
  if (scores.length === 0) {
    return 0;
  }
  const worst = Math.min(...scores);
  const average = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  return Math.min(average, worst + 0.75);
}

export function estimateGrade(image: RasterImage): GradeEstimate {
  const quality = assessQuality(image);
  const centering = measureCentering(image);
  const wear = measureWear(image, centering);
  const numeric = combineSubgrades([centering.score, wear.corners, wear.edges, wear.surface]);
  const grade = mapNumericGrade(numeric);
  const confidence = Number(
    Math.min(0.92, Math.max(0.18, quality.score * (quality.ok ? 0.95 : 0.55))).toFixed(2),
  );

  const notes: string[] = [
    "This is an unofficial computer-vision estimate, not a PSA grade.",
    `Centering measured at ${formatRatio(centering.horizontalRatio)} left/right and ${formatRatio(centering.verticalRatio)} top/bottom.`,
  ];
  if (!quality.ok) {
    notes.push("Image-quality checks failed, so the estimate is less reliable.");
  }
  if (grade === "below_7") {
    notes.push("Visible wear or centering falls outside the 7–10 range this tool reports.");
  }

  return {
    grade,
    label: grade === "below_7" ? "Below 7 (estimate)" : PSA_GRADE_LABELS[grade],
    confidence,
    quality,
    centering,
    wear,
    notes,
  };
}

export function formatRatio(ratio: number): string {
  const left = Math.round(ratio * 100);
  return `${left}/${100 - left}`;
}

export function formatGrade(grade: EstimatedGrade): string {
  return grade === "below_7" ? "<7" : String(grade);
}
