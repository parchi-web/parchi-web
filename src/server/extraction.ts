import "server-only";

export type ExtractedAnchor = {
  pageIndex: number;
  box: { x: number; y: number; w: number; h: number };
  tokenIds: string[];
};

export type ExtractedDate = {
  textVerbatim: string;
  labelVerbatim: string;
  on: string;
  ambiguous: boolean;
  anchor: ExtractedAnchor;
};

export type ExtractedValue = {
  analyteVerbatim: string;
  valueVerbatim: string;
  unitVerbatim: string;
  rangeVerbatim: string;
  anchor: ExtractedAnchor;
};

export type ExtractionResult = {
  engineVersion: string;
  inputClass: "native_text" | "scan" | "photo";
  kind: "lab_report" | "prescription" | "bill" | "pharmacy_bill" | "unsure";
  kindCues: string[];
  facility: string;
  doctor: string;
  quality: { grade: "clear" | "check" | "unread"; reasons: string[] };
  pages: {
    pageIndex: number;
    renderedWidth: number;
    renderedHeight: number;
    rotationApplied: number;
    hasText: boolean;
  }[];
  completeness: {
    pageCountByParser: Record<string, number>;
    parsersAgree: boolean;
    pageCount: number | null;
    pagesWithText: number;
    coverage: number;
    disagreements: string[];
  };
  observedOn: string | null;
  dates: ExtractedDate[];
  values: ExtractedValue[];
  unread: {
    pageIndex: number;
    text: string;
    box: { x: number; y: number; w: number; h: number };
  }[];
  refused: {
    analyteVerbatim: string;
    valueVerbatim: string;
    pageIndex: number;
    reason: string;
    detail: string;
  }[];
};

export class ExtractionUnavailable extends Error {}
export class ExtractionRefused extends Error {}

const TIMEOUT_MS = 120_000;

export async function extract(
  bytes: Blob,
  filename: string,
  contentType: string,
): Promise<ExtractionResult> {
  const base = process.env.EXTRACTION_SERVICE_URL;
  const token = process.env.EXTRACTION_SERVICE_TOKEN;

  if (!base || !token) {
    throw new ExtractionUnavailable(
      "The extraction service is not configured for this environment.",
    );
  }

  const form = new FormData();
  form.append("file", new File([bytes], filename, { type: contentType }));

  let response: Response;
  try {
    response = await fetch(new URL("/extract", base), {
      method: "POST",
      headers: serviceHeaders(token),
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    throw new ExtractionUnavailable(
      "The extraction service did not answer. Start it and try this document again.",
      { cause },
    );
  }

  if (response.status === 401 || response.status === 503) {
    throw new ExtractionUnavailable(
      "The extraction service rejected this server's credentials.",
    );
  }

  if (!response.ok) {
    const detail = await readDetail(response);
    throw new ExtractionRefused(detail ?? `The engine could not read this document.`);
  }

  return (await response.json()) as ExtractionResult;
}

export async function renderPage(
  bytes: Blob,
  filename: string,
  contentType: string,
  pageIndex: number,
  flatten: boolean,
): Promise<ArrayBuffer> {
  const base = process.env.EXTRACTION_SERVICE_URL;
  const token = process.env.EXTRACTION_SERVICE_TOKEN;

  if (!base || !token) {
    throw new ExtractionUnavailable(
      "The extraction service is not configured for this environment.",
    );
  }

  const form = new FormData();
  form.append("file", new File([bytes], filename, { type: contentType }));
  form.append("page", String(pageIndex));
  form.append("flatten", String(flatten));

  let response: Response;
  try {
    response = await fetch(new URL("/page", base), {
      method: "POST",
      headers: serviceHeaders(token),
      body: form,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    throw new ExtractionUnavailable("The extraction service did not answer.", { cause });
  }

  if (!response.ok) {
    const detail = await readDetail(response);
    throw new ExtractionRefused(detail ?? "That page could not be rendered.");
  }

  return response.arrayBuffer();
}

function serviceHeaders(token: string): Record<string, string> {
  const gateway = process.env.EXTRACTION_GATEWAY_TOKEN;
  return gateway
    ? { Authorization: `Bearer ${gateway}`, "X-Parchi-Token": token }
    : { Authorization: `Bearer ${token}` };
}

async function readDetail(response: Response): Promise<string | null> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    return typeof body.detail === "string" ? body.detail : null;
  } catch {
    return null;
  }
}
