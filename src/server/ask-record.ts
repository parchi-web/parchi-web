import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { AskAnswer, AskRecord } from "@/server/ask";
import { ask, documentCitation, lineCitation, readingCitation, urgentAnswer } from "@/server/ask";
import { SYSTEM_PROMPT, buildEvidence, checkReply, parseReply } from "@/server/ask-ai";

const PAGE = 1000;
const TIMEOUT_MS = 20_000;
const GROQ = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

export type AskResult = AskAnswer & { general: string; source: "ai" | "search" };

async function everyRow<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await fetchPage(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

function oneOf<T>(joined: T | T[] | null): T | null {
  return Array.isArray(joined) ? (joined[0] ?? null) : joined;
}

export async function loadRecord(db: SupabaseClient, subjectId: string): Promise<AskRecord> {
  const docs = await everyRow<{
    id: string;
    kind: string | null;
    observed_on: string | null;
    facility_verbatim: string;
    doctor_verbatim: string;
    page_count: number | null;
    status: string;
    document_extractions: { quality: string | null } | { quality: string | null }[] | null;
  }>((from, to) =>
    db
      .from("documents")
      .select(
        "id, kind, observed_on, facility_verbatim, doctor_verbatim, page_count, status, document_extractions(quality)",
      )
      .eq("subject_id", subjectId)
      .order("id")
      .range(from, to),
  );

  const ids = docs.map((d) => d.id);
  const byId = new Map(docs.map((d) => [d.id, d]));
  if (!ids.length) return { readings: [], documents: [], lines: [], spellings: {} };

  const [values, lines, reviews, spellings] = await Promise.all([
    everyRow<{
      id: string;
      document_id: string;
      analyte_verbatim: string;
      value_verbatim: string;
      unit_verbatim: string;
      range_verbatim: string;
      page_index: number;
    }>((from, to) =>
      db
        .from("extracted_values")
        .select(
          "id, document_id, analyte_verbatim, value_verbatim, unit_verbatim, range_verbatim, page_index",
        )
        .in("document_id", ids)
        .order("id")
        .range(from, to),
    ),
    everyRow<{ id: string; document_id: string; text_verbatim: string; page_index: number }>(
      (from, to) =>
        db
          .from("unread_lines")
          .select("id, document_id, text_verbatim, page_index")
          .in("document_id", ids)
          .order("id")
          .range(from, to),
    ),
    everyRow<{ document_id: string; read_analyte: string; read_value: string; page_index: number }>(
      (from, to) =>
        db
          .from("value_reviews")
          .select("document_id, read_analyte, read_value, page_index")
          .in("document_id", ids)
          .eq("verdict", "wrong")
          .order("id")
          .range(from, to),
    ),
    everyRow<{ spelling_key: string; measurement: string }>((from, to) =>
      db.from("analyte_spellings").select("spelling_key, measurement").order("spelling_key").range(from, to),
    ),
  ]);

  const marked = new Set(
    reviews.map((r) => JSON.stringify([r.document_id, r.page_index, r.read_analyte, r.read_value])),
  );
  const quality = (d: (typeof docs)[number] | undefined) =>
    d ? (oneOf(d.document_extractions)?.quality ?? null) : null;

  return {
    spellings: Object.fromEntries(spellings.map((s) => [s.spelling_key, s.measurement])),
    documents: docs.map((d) => ({
      id: d.id,
      kind: d.kind,
      on: d.observed_on,
      facility: d.facility_verbatim,
      doctor: d.doctor_verbatim,
      pages: d.page_count,
      readable: quality(d) !== "unread" && d.status !== "failed",
    })),
    readings: values.map((v) => {
      const d = byId.get(v.document_id);
      return {
        id: v.id,
        documentId: v.document_id,
        analyte: v.analyte_verbatim,
        value: v.value_verbatim,
        unit: v.unit_verbatim,
        range: v.range_verbatim,
        pageIndex: v.page_index,
        on: d?.observed_on ?? null,
        facility: d?.facility_verbatim ?? "",
        trusted:
          quality(d) === "clear" &&
          !marked.has(
            JSON.stringify([v.document_id, v.page_index, v.analyte_verbatim, v.value_verbatim]),
          ),
      };
    }),
    lines: lines.map((l) => {
      const d = byId.get(l.document_id);
      return {
        id: l.id,
        documentId: l.document_id,
        text: l.text_verbatim,
        pageIndex: l.page_index,
        on: d?.observed_on ?? null,
        facility: d?.facility_verbatim ?? "",
      };
    }),
  };
}

export type EarlierTurn = { question: string; answer: string };

async function callModel(
  question: string,
  payload: string,
  earlier: EarlierTurn[],
): Promise<string | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  try {
    const response = await fetch(`${process.env.AI_BASE_URL ?? GROQ}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.AI_MODEL ?? DEFAULT_MODEL,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: JSON.stringify({ earlier, question, evidence: JSON.parse(payload) }) },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      console.warn("ask: model refused", response.status);
      return null;
    }
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return body.choices?.[0]?.message?.content ?? null;
  } catch (err) {
    console.warn("ask: model unavailable", err instanceof Error ? err.name : "error");
    return null;
  }
}

export async function answerQuestion(
  db: SupabaseClient,
  subjectId: string,
  question: string,
  earlier: EarlierTurn[] = [],
): Promise<AskResult> {
  const urgent = urgentAnswer(question);
  if (urgent) return { ...urgent, general: "", source: "search" };

  const record = await loadRecord(db, subjectId);
  const fallback = ask(question, record);
  const plain: AskResult = { ...fallback, general: "", source: "search" };

  if (!record.documents.length) return plain;

  const evidence = buildEvidence(record);
  const raw = await callModel(
    question,
    JSON.stringify({
      readings: evidence.readings,
      documents: evidence.documents,
      prescribed: evidence.prescribed,
    }),
    earlier,
  );
  const reply = raw ? parseReply(raw) : null;
  if (!reply) return plain;

  const verdict = checkReply(reply, evidence);
  if (!verdict.ok) {
    console.warn("ask: reply refused", verdict.reason);
    return plain;
  }

  const citations = reply.cites.flatMap((ref) => {
    const r = evidence.readingByRef.get(ref);
    if (r) return [readingCitation(r)];
    const d = evidence.documentByRef.get(ref);
    if (d) return [documentCitation(d)];
    const l = evidence.lineByRef.get(ref);
    return l ? [lineCitation(l)] : [];
  });

  if (!citations.length && fallback.found && !reply.smalltalk) return plain;

  return {
    found: citations.length > 0 || reply.smalltalk || Boolean(reply.general),
    headline: reply.answer,
    citations,
    more: 0,
    notes: reply.smalltalk ? [] : fallback.notes,
    general: reply.general,
    source: "ai",
  };
}
