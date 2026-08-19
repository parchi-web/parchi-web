export type InputClass = "native_text" | "scan" | "photo";

export type Lane = "native" | "scan" | "photo" | "cloud_fallback";

export const RENDER_DPI = 200;

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface PageTransform {
  pageIndex: number;

  renderedWidth: number;
  renderedHeight: number;

  rotationApplied: number;

  sourceRotationHonoured: boolean;
}

export interface DetectedToken {
  pageIndex: number;
  box: Box;

  text: string;

  rawScore: number;
}

export interface Anchor {
  pageIndex: number;
  box: Box;

  tokenIds: string[];
}

export type ReferenceRange =
  | {
      kind: "absolute";
      low: number | null;
      high: number | null;
      unitVerbatim: string;
    }
  | {
      kind: "conditional";

      condition: string;
      branches: { when: string; low: number | null; high: number | null }[];
      unitVerbatim: string;
    }
  | { kind: "unresolved"; reason: string; unitVerbatim: string };

export interface ExtractedValue {
  id: string;
  documentId: string;

  analyteVerbatim: string;
  valueVerbatim: string;
  unitVerbatim: string;

  analyteCode: string | null;

  valueNormalised: { value: number; unit: string } | null;

  referenceRange: ReferenceRange | null;

  anchor: Anchor;

  lane: Lane;

  confidence: number;

  engineVersion: string;
  modelVersion: string | null;
}

export interface Interpretation {
  id: string;
  text: string;

  citedValueIds: string[];
  modelVersion: string;
}

export type Lookup<T> =
  | { status: "found"; value: T }
  | { status: "absent_from_record" }
  | { status: "extraction_failed"; reason: string };

export interface CompletenessReport {
  pageCountByParser: Record<string, number>;
  parsersAgree: boolean;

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
