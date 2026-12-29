export interface RasterImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type QualityIssueCode =
  | "too_small"
  | "too_large"
  | "bad_aspect"
  | "too_dark"
  | "too_bright"
  | "blurry"
  | "unsupported_type";

export interface QualityIssue {
  code: QualityIssueCode;
  message: string;
}

export interface QualityReport {
  ok: boolean;
  score: number;
  issues: QualityIssue[];
  blurVariance: number;
  meanLuma: number;
}

export interface CenteringReport {
  left: number;
  right: number;
  top: number;
  bottom: number;
  horizontalRatio: number;
  verticalRatio: number;
  score: number;
  cardBox: Rect;
  innerBox: Rect | null;
}

export interface WearReport {
  corners: number;
  edges: number;
  surface: number;
  cornerWhitening: number;
  edgeWhitening: number;
  surfaceDefectRatio: number;
}

export type EstimatedGrade = 7 | 8 | 9 | 10 | "below_7";

export interface GradeEstimate {
  grade: EstimatedGrade;
  label: string;
  confidence: number;
  quality: QualityReport;
  centering: CenteringReport;
  wear: WearReport;
  notes: string[];
}

export const PSA_GRADE_LABELS: Record<Exclude<EstimatedGrade, "below_7">, string> = {
  10: "Gem Mint (estimate)",
  9: "Mint (estimate)",
  8: "Near Mint-Mint (estimate)",
  7: "Near Mint (estimate)",
};
