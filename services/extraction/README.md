# parchi-extraction

The extraction engine. Deliberately a standalone service behind an HTTP
interface so it stays replaceable and so PRD Surface F (extraction API)
remains possible.

## Boundaries

This service has **no database access and no network egress**. It receives
bytes and returns anchored values. Everything it needs arrives in the request.

- Parsing runs in a sandboxed worker with hard CPU, memory, wall-clock and
  decompressed-size caps (audit S3).
- Egress is denied by default, which closes PDF-triggered SSRF (audit S4).
- Nothing is logged except identifiers — never document content (audit S7).

## The rule the whole design turns on

**Whatever produces a value may not also certify where it came from.**

Coordinates originate only from a non-generative text detector. Values may come
from anywhere, including a vision model. A value is persisted only when its
characters are found among detected tokens inside the region claimed for it.

    lanes/   native | scan | photo — each emits detector tokens in one
             canonical coordinate space (audit T3)
    anchor/  matches proposed values to detector tokens; no match, no value
             (audit T2)
    eval/    golden-set gate — merge-blocking, stratified by lab tier

## Layout

    parchi_extraction/
      lanes/    input-class routing and per-lane extraction
      anchor/   the provenance gate
      eval/     accuracy, coverage and cost gates

## Test data

Real patient documents never enter this repository. The golden set lives
outside it under separate governance (audit A3, M7); CI fixtures are synthetic
and that is enforced by a test, not by discipline.
