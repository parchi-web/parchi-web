/**
 * Shared contracts between the Next.js app (src/) and the extraction service
 * (services/extraction/). This file is the single source of truth for the
 * provenance invariant. If a type here permits an unanchored value, the
 * invariant is broken at the type level and every downstream check is theatre.
 *
 * Audit references in comments point at findings in the pre-implementation
 * audit; see docs/architecture.md.
 */

/** Which of the three input classes a document turned out to be. */
export type InputClass = "native_text" | "scan" | "photo";

/** Which pipeline lane produced a reading. Confidence is only comparable within a lane (T13). */
export type Lane = "native" | "scan" | "photo" | "cloud_fallback";

/**
 * The canonical coordinate space (T3).
 *
 * Every lane must emit boxes in ONE space: normalised [0,1] against the page
 * as rendered to a raster at RENDER_DPI, after any deskew/rotation correction.
 * Native-PDF lanes must convert from PDF user space through an explicit
 * transform — PDF y-axis points up, /CropBox may not start at the origin, and
 * /Rotate is applied by viewers but not by most parsers. Skipping that
 * conversion silently places every box in the wrong place.
 */
export const RENDER_DPI = 200;

export interface Box {
  /** All normalised to [0,1] in the canonical space above. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Records how the canonical space was reached from the untouched original,
 * so any box can be mapped back to source bytes. The original file is never
 * mutated by preprocessing — corrections live here instead.
 */
export interface PageTransform {
  pageIndex: number;
  /** Page size in the canonical raster, in pixels. */
  renderedWidth: number;
  renderedHeight: number;
  /** Degrees applied clockwise during deskew/rotation correction. */
  rotationApplied: number;
  /** True when /Rotate was present on the source page and honoured. */
  sourceRotationHonoured: boolean;
}

/**
 * A region of a page, produced by a NON-GENERATIVE text detector.
 *
 * This is the only admissible origin of coordinates (T2). A vision model may
 * propose values but may not certify where they came from — VLM grounding
 * emits plausible boxes for content that is not present, so a hallucinated
 * value carrying a hallucinated box would otherwise pass the gate cleanly.
 */
export interface DetectedToken {
  pageIndex: number;
  box: Box;
  /** Verbatim text as detected, in the script it was printed in. */
  text: string;
  /** Raw detector score. Calibrate per lane before thresholding (T13). */
  rawScore: number;
}

/**
 * An anchor is part of a value's identity, not an attribute hanging off it.
 * A value that loses its anchor is not a degraded value — it is not a value.
 */
export interface Anchor {
  pageIndex: number;
  box: Box;
  /** Ids of the detector tokens whose text matched. Never empty. */
  tokenIds: string[];
}

/** Reference ranges may be conditional on data not present on the row (T5). */
export type ReferenceRange =
  | { kind: "absolute"; low: number | null; high: number | null; unitVerbatim: string }
  | {
      kind: "conditional";
      /** e.g. "sex", "age_band" — the discriminator printed on the report. */
      condition: string;
      branches: { when: string; low: number | null; high: number | null }[];
      unitVerbatim: string;
    }
  /**
   * The condition could not be resolved from data already on the document.
   * Out-of-range marking MUST be suppressed. Unresolved is a correct answer;
   * a confident wrong flag is not.
   */
  | { kind: "unresolved"; reason: string; unitVerbatim: string };

/**
 * A value read off a page. Distinct from anything a model wrote *about* the
 * page — see Interpretation below. These must never share a table.
 */
export interface ExtractedValue {
  id: string;
  documentId: string;

  /** Exactly as printed, in the script printed. Never normalised in place (M8). */
  analyteVerbatim: string;
  valueVerbatim: string;
  unitVerbatim: string;

  /**
   * Canonical analyte code, LOINC-backed (T7). Null means unmapped — such a
   * value is stored and displayed but MUST be excluded from trends. Joining
   * trends on the verbatim string splits one analyte across spellings and,
   * worse, merges distinct tests with similar names.
   */
  analyteCode: string | null;

  /**
   * Populated only when the analyte appears in the per-analyte conversion
   * allowlist (T6). Conversion factors are analyte-specific; a generic
   * converter produces well-formed, fully-anchored, wrong numbers.
   */
  valueNormalised: { value: number; unit: string } | null;

  referenceRange: ReferenceRange | null;

  /** Non-optional. There is no code path that persists a value without one. */
  anchor: Anchor;

  lane: Lane;
  /** Calibrated against the golden set, so the threshold means the same thing per lane. */
  confidence: number;

  /** Versions are data, not deployment trivia — re-running an old document must be explainable. */
  engineVersion: string;
  modelVersion: string | null;
}

/**
 * Anything a model wrote rather than read: a summary, a plain-language
 * explanation, an answer. Deliberately a separate type from ExtractedValue so
 * the two cannot be confused for one another downstream.
 */
export interface Interpretation {
  id: string;
  text: string;
  /** Must resolve to values assembled OUTSIDE the model (S2). */
  citedValueIds: string[];
  modelVersion: string;
}

/**
 * Absence must be representable and distinct from a failed extraction (§07),
 * so retrieval can say "the record does not contain this" honestly.
 */
export type Lookup<T> =
  | { status: "found"; value: T }
  | { status: "absent_from_record" }
  | { status: "extraction_failed"; reason: string };

/** Result of the page-completeness gate (T4). */
export interface CompletenessReport {
  /** Independent parsers must agree; comparing a count against itself proves nothing. */
  pageCountByParser: Record<string, number>;
  parsersAgree: boolean;
  /** Fraction of detected text area actually consumed. A silently empty page fails here. */
  coverageByPage: number[];
  coverageFloor: number;
  passed: boolean;
}

export interface DocumentRecord {
  id: string;
  subjectId: string;
  inputClass: InputClass;
  transforms: PageTransform[];
  completeness: CompletenessReport;
}
