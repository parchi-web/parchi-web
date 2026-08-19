# Architecture

Why the repository is shaped this way, and which decisions are already closed.
Findings referenced as `T2`, `S1` etc. come from the pre-implementation audit
against the PRD.

## Why polyglot

The PRD sets a hard rejection criterion for tooling: anything that returns text
without coordinates cannot be used for extracted values, because no coordinates
means no provenance. Every candidate that satisfies it — pdfplumber, PyMuPDF,
PaddleOCR, Surya, Docling, olmOCR — is Python. TypeScript-only would leave
cloud document AI as the only option, which hands every page to a third party,
fails the PRD's "somewhere we control" requirement, and costs roughly ₹35 per
40-page bundle at layout pricing (`A2`).

So the engine is Python, isolated behind an HTTP interface, in `services/`.
The interface is not incidental: it is what keeps the engine replaceable when
the v0 benchmark picks a winner, and what keeps Surface F possible.

## The provenance invariant, implemented

> Whatever produces a value may not also certify where it came from.

Stated as a gate: coordinates originate only from a non-generative text
detector; a value is persisted only when its literal characters are found among
detected tokens inside the region claimed for it (`T2`).

This matters because vision-language models emit plausible bounding boxes for
content that is not present. A hallucinated value carrying a hallucinated box
satisfies "every value has an anchor" perfectly. The reader proposes; the
detector disposes.

`packages/contracts/src/index.ts` makes `anchor` non-optional on
`ExtractedValue`, so there is no code path that persists a value without one.

## One coordinate space

All lanes emit boxes normalised to `[0,1]` against the page as rendered at
`RENDER_DPI`, after deskew and rotation correction (`T3`).

Native-PDF lanes must convert from PDF user space through an explicit,
tested transform. Three things silently break otherwise:

- the PDF y-axis points up, the raster's points down
- `/CropBox` may not start at the origin
- `/Rotate` is applied by viewers and ignored by most parsers

The original file is never mutated by preprocessing. Corrections live in
`PageTransform`, so any anchor maps back to untouched bytes.

## Three lanes, one router

No engine leads across all document classes, so input class is detected first
and routed.

| Lane | Engine | Coordinates | Notes |
| --- | --- | --- | --- |
| native | pdfplumber + PyMuPDF | char-level, native | Two parsers give the `T4` agreement check for free |
| scan | PaddleOCR | detector boxes | Strongest reported Devanagari accuracy of the open engines; CPU-capable |
| photo | layout model + VLM reader | **reader: not admissible** | Proposes structure; lane-2 detector boxes certify |
| fallback | Google Doc AI / Azure DI | polygons | Metered, only where self-hosted lanes fail the gate |

## Completeness

"Pages in equals pages processed" is necessary and insufficient (`T4`). Page
count is parser-dependent on malformed files, so comparing one parser's count
against itself proves nothing; and a page can be counted as processed while
yielding nothing at all.

`CompletenessReport` therefore carries per-parser counts, an agreement flag,
and per-page coverage against a floor. A silently empty page fails the gate.

## Values are not interpretations

`ExtractedValue` and `Interpretation` are separate types and must never share a
table. A number read off a page and a sentence written about it are different
kinds of claim with different failure modes, and collapsing them into one field
with a flag guarantees they are eventually confused.

`Lookup<T>` makes absence representable and distinct from failure, so retrieval
can say "the record does not contain this" honestly rather than returning a
null that might mean either.

## Security boundaries assumed from the first commit

- The extraction service has no database access and no network egress. Egress
  denial closes PDF-triggered SSRF as a class (`S4`).
- Parsing runs sandboxed with hard CPU, memory, wall-clock and
  decompressed-size caps; type is sniffed from content, never from filename or
  client-declared MIME (`S3`).
- Workers act under a per-job identity scoped to one record, never a global
  service role — a service-role credential bypasses row-level security
  entirely, which is the classic cross-tenant hole (`S1`).
- Document text is data and never occupies an instruction position. Extraction
  is a constrained-schema call; the answering context holds no tools, no
  network and no secrets, and its citations resolve to a candidate set
  assembled outside the model (`S2`).
- Logging carries identifiers only, never content, and filenames are hashed at
  ingest (`S7`).
- Stored originals are reached only through short-lived, single-object signed
  URLs minted after an authorisation check (`S8`).

## Open before v0 closes

These block architecture, not just implementation:

1. Key recovery — password-derived and unrecoverable, or operator-recoverable
   and therefore operator-readable (`M1`).
2. Encrypted values or queryable values. This decides where trends are computed
   and what the deletion claim may honestly say (`T10`).
3. Whose data it is, legally, when a caregiver uploads a parent's records. It
   shapes the schema, so it cannot wait for pre-launch legal review (`M2`).
4. The per-page cost ceiling, now that per-document is the wrong unit (`A2`).
