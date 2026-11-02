import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { AskAnswer, AskRecord } from "@/server/ask";
import {
  ask,
  asksAboutHealth,
  asksAboutPerson,
  asksForAdvice,
  documentCitation,
  lineCitation,
  readingCitation,
  urgentAnswer,
} from "@/server/ask";
import {
  ROUTE_PROMPT,
  SYSTEM_PROMPT,
  buildEvidence,
  checkReply,
  checkRoute,
  factSummary,
  withoutVerdicts,
  parseReply,
  parseRoute,
} from "@/server/ask-ai";

const PAGE = 1000;
const TIMEOUT_MS = 20_000;
const MAX_WAIT_SECONDS = 12;
const REFUSED_HEADLINE =
  "I cannot advise on that, it is one for your doctor. I can go through what your reports say or explain any medical term.";

const BUSY_NOTE =
  "The AI is busy right now, so this is a plain search of your papers. Ask again in a minute for a fuller answer.";
const GROQ = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = "openai/gpt-oss-120b";

export type AskResult = AskAnswer & {
  general: string;
  questions?: string[];
  source: "ai" | "search";
};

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

export type EarlierTurn = { question: string; answer: string; quotesRecords?: boolean };

type ModelOutcome = { raw: string | null; busy: boolean };

async function callModel(
  question: string,
  payload: string,
  earlier: EarlierTurn[],
  rejectedBecause?: string,
  system = SYSTEM_PROMPT,
): Promise<ModelOutcome> {
  const key = process.env.AI_API_KEY;
  if (!key) return { raw: null, busy: false };

  const request = () =>
    fetch(`${process.env.AI_BASE_URL ?? GROQ}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.AI_MODEL ?? DEFAULT_MODEL,
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: JSON.stringify({
            earlier: earlier.map(({ question: q, answer }) => ({ question: q, answer })),
            question,
            rejectedBecause,
            evidence: JSON.parse(payload),
          }) },
        ],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

  try {
    let response = await request();
    if (response.status === 429) {
      const wait = Number(response.headers.get("retry-after") ?? 0);
      if (wait > 0 && wait <= MAX_WAIT_SECONDS) {
        await new Promise((done) => setTimeout(done, wait * 1000));
        response = await request();
      }
    }
    if (response.status === 429) {
      console.warn("ask: model rate limited");
      return { raw: null, busy: true };
    }
    if (!response.ok) {
      console.warn("ask: model refused", response.status);
      return { raw: null, busy: true };
    }
    const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    return { raw: body.choices?.[0]?.message?.content ?? null, busy: false };
  } catch (err) {
    console.warn("ask: model unavailable", err instanceof Error ? err.name : "error");
    return { raw: null, busy: true };
  }
}

export async function answerWithoutRecords(
  db: SupabaseClient,
  subjectId: string,
  question: string,
  earlier: EarlierTurn[],
  aiAllowed: boolean,
): Promise<AskResult | null> {
  const urgent = urgentAnswer(question);
  if (urgent) return { ...urgent, general: "", source: "search" };
  if (!aiAllowed || asksAboutPerson(question)) return null;

  const held = await loadRecord(db, subjectId);
  if (ask(question, held).found) return null;

  const { raw } = await callModel(
    question,
    "null",
    earlier.map((t) => ({ question: t.question, answer: t.quotesRecords ? "" : t.answer })),
    undefined,
    ROUTE_PROMPT,
  );
  const reply = raw ? parseRoute(raw) : null;
  if (!reply || !checkRoute(reply)) return null;

  return {
    found: true,
    headline: reply.route === "chat" ? reply.answer : "",
    citations: [],
    more: 0,
    notes: [],
    general: reply.route === "general" ? reply.general : "",
    questions: [],
    source: "ai",
  };
}

export async function answerQuestion(
  db: SupabaseClient,
  subjectId: string,
  question: string,
  earlier: EarlierTurn[] = [],
  aiAllowed = false,
): Promise<AskResult> {
  const urgent = urgentAnswer(question);
  if (urgent) return { ...urgent, general: "", source: "search" };

  const record = await loadRecord(db, subjectId);
  const fallback = ask(question, record);
  const plain: AskResult = { ...fallback, general: "", source: "search" };

  if (!record.documents.length) return plain;

  const evidence = buildEvidence(record);

  const safeSummary = (): AskResult => {
    if (plain.found && !asksAboutHealth(question)) return plain;
    const summary = factSummary(evidence);
    if (!summary) return plain;
    return {
      ...plain,
      found: true,
      headline: summary.headline,
      citations: summary.cites.flatMap((ref) => {
        const r = evidence.readingByRef.get(ref);
        return r ? [readingCitation(r)] : [];
      }),
    };
  };

  if (!aiAllowed) return asksAboutHealth(question) ? safeSummary() : plain;

  const payload = JSON.stringify({
      readings: evidence.readings,
      documents: evidence.documents,
      prescribed: evidence.prescribed,
      facts: evidence.facts,
    });
  const { raw, busy } = await callModel(question, payload, earlier);
  let reply = raw ? parseReply(raw) : null;
  if (!reply) {
    if (!busy) return plain;
    if (!plain.found && !asksAboutHealth(question)) {
      return {
        ...plain,
        headline: "I could not check that just now because the AI is busy. Please ask again in a minute.",
        notes: [],
      };
    }
    const shown = safeSummary();
    return { ...shown, notes: [BUSY_NOTE, ...shown.notes] };
  }

  const refused = (): AskResult =>
    plain.found || asksAboutHealth(question) || earlier.some((t) => t.quotesRecords)
      ? safeSummary()
      : { ...plain, found: true, headline: REFUSED_HEADLINE, notes: [] };

  let verdict = checkReply(reply, evidence);
  if (!verdict.ok) {
    console.warn("ask: reply refused", verdict.reason);
    const retry = await callModel(question, payload, earlier, verdict.reason);
    const second = retry.raw ? parseReply(retry.raw) : null;
    if (!second) return refused();
    reply = second;
    verdict = checkReply(reply, evidence);
    if (!verdict.ok) {
      console.warn("ask: reply refused twice", verdict.reason);
      const trimmed = withoutVerdicts(reply);
      verdict = checkReply(trimmed, evidence);
      if (!trimmed.answer || !verdict.ok) return refused();
      reply = trimmed;
    }
  }

  const checked = verdict.reply;

  const citations = reply.cites.flatMap((ref) => {
    const r = evidence.readingByRef.get(ref);
    if (r) return [readingCitation(r)];
    const d = evidence.documentByRef.get(ref);
    if (d) return [documentCitation(d)];
    const l = evidence.lineByRef.get(ref);
    return l ? [lineCitation(l)] : [];
  });

  if (!citations.length && !reply.smalltalk && !reply.general && asksForAdvice(question)) {
    return { ...plain, found: true, headline: REFUSED_HEADLINE, notes: [] };
  }

  if (!citations.length && fallback.found && !reply.smalltalk) return plain;

  return {
    found: citations.length > 0 || reply.smalltalk || Boolean(reply.general),
    headline: reply.answer,
    citations,
    more: 0,
    notes: reply.smalltalk ? [] : fallback.notes,
    general: reply.general,
    questions: checked.questions ?? [],
    source: "ai",
  };
}
