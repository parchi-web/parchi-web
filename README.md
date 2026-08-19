<p align="center">
  <img src="docs/brand/opengraph.png" alt="Parchi — ten years of hospital paper, one search box" width="100%">
</p>

<h1 align="center">parchi-web</h1>

<p align="center">
  A personal health record organiser, for whoever is carrying the folder.
</p>

---

This repository is the foundation. Per the PRD, **nothing user-facing ships until v0
produces numbers**: one extraction stack clearing the accuracy and coordinate
requirements on real Indian lab layouts, and a privacy architecture written down as a
mechanism rather than a promise.

## Layout

```
src/                      Next.js application
  app/                    routes, icons, opengraph image
  components/             UI, sheets, brand mark
  lib/                    site config, utilities
packages/
  contracts/              shared types — the provenance invariant lives here
services/
  extraction/             Python extraction engine, isolated behind HTTP
docs/
  architecture.md         why the repo is shaped this way
  brand/                  exported icon, apple icon, opengraph image
```

The extraction engine is a separate service in a separate language because every tool
that returns page-region coordinates — pdfplumber, PyMuPDF, PaddleOCR, Surya, Docling —
is Python. Keeping it behind an interface also keeps the extraction API surface possible.

## The invariant

**A value that cannot be anchored to a region of a source page is rejected before it is
persisted.** Hallucination is prevented structurally, not by prompt instruction.

Everything follows from one rule:

> Whatever produces a value may not also certify where it came from.

Coordinates come only from a non-generative text detector. Values may come from anywhere,
including a vision model. A value is stored only when its characters are found among
detected tokens inside the region claimed for it. Without this split the invariant is
circular — a model that fabricates a value will fabricate a bounding box to go with it,
and the gate passes.

It is enforced at the type level in `packages/contracts/src/index.ts`. See
`docs/architecture.md`.

## Stack

| | |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript |
| UI | Tailwind 4, shadcn/ui, HugeIcons |
| Engine | Python 3.11, pdfplumber, PyMuPDF, PaddleOCR |
| Package manager | pnpm |

## Getting started

```bash
pnpm install
pnpm dev

cd services/extraction
python -m venv .venv && . .venv/bin/activate
pip install -e ".[dev]"
pytest
```

Copy `.env.example` to `.env.local` and fill it. Never commit the filled file.

## Test data

Real patient documents never enter this repository. The golden set lives outside it under
separate governance; CI fixtures are synthetic, enforced by the `no-patient-data` job
rather than by discipline.

## Non-goals, permanently

No diagnosis, no clinical advice, no drug-interaction warnings, at any version. Parchi
organises, retrieves and cites. Explaining what a test measures is allowed; saying what a
result means for a person is not.
