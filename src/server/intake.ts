import "server-only";
import { PDFDocument } from "pdf-lib";

export const MAX_BYTES = 25 * 1024 * 1024;

export const ACCEPTED = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
] as const;

export type Accepted = (typeof ACCEPTED)[number];

export function isAccepted(t: string): t is Accepted {
  return (ACCEPTED as readonly string[]).includes(t);
}

export type Measured =
  | { ok: true; pages: number; inputClass: "photo" | null }
  | { ok: false; reason: string };

/**
 * Counts pages for the budget only. The extraction service does its own count
 * and that one is authoritative, because page count is parser dependent on
 * malformed files and one parser agreeing with itself proves nothing.
 *
 * Input class is left null for PDFs on purpose. Deciding native text against
 * scan needs the content stream, and that decision belongs to the lane router.
 */
export async function measure(
  bytes: ArrayBuffer,
  contentType: string,
): Promise<Measured> {
  if (bytes.byteLength === 0) {
    return { ok: false, reason: "That file arrived empty." };
  }
  if (bytes.byteLength > MAX_BYTES) {
    return { ok: false, reason: "That file is over 25 MB." };
  }

  if (contentType !== "application/pdf") {
    return { ok: true, pages: 1, inputClass: "photo" };
  }

  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(bytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });
  } catch {
    return {
      ok: false,
      reason: "That PDF could not be opened. It may be damaged or password protected.",
    };
  }

  const pages = pdf.getPageCount();
  if (pages < 1) {
    return { ok: false, reason: "That PDF reports no pages." };
  }

  return { ok: true, pages, inputClass: null };
}
